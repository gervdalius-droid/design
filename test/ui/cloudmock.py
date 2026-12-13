"""A local stand-in for the workshop's Supabase (PostgREST + the lock functions of db/workshop/0019_project_locks.sql),
in memory, for two browsers (= two computers) in cloud_test.py. Only what builder2's cloud.js, locks.js, project-lock.js
and workshop-auth.js call is answered as PostgREST / the SQL answer it; the other apps' tables (notices, ...) answer empty.

  builder_projects  GET   ?select=cols[&id=in.(..)|&id=eq.x]
                    POST  ?on_conflict=id  Prefer: resolution=merge-duplicates | ignore-duplicates [, return=representation]
                    PATCH ?id=eq.x&updated_at=lte.t&select=id  Prefer: return=representation   (eq neq lt lte gt gte is in)
  workspaces        GET   ?select=data&id=eq.x      POST ?on_conflict=id  (upsert, columns given replace)
  rpc/workshop_me, rpc/lock_open, rpc/lock_beat, rpc/lock_close, rpc/lock_list   (the SQL's logic, ttl 120 s)
Timestamps come back as Postgres writes timestamptz in JSON ("2026-12-13T10:20:30.123+00:00").
Failures can be injected per request (status, a dropped connection, a delay, or the write done and then an error).
"""
import json, threading, time, re, urllib.parse, socket
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from datetime import datetime, timezone, timedelta

LOCK_TTL = 120.0


def now():
    return datetime.now(timezone.utc)


def parse_ts(s):
    """a time as Postgres reads one: any number of fraction digits ("…09.71+00:00", as it writes them; Python 3.9's
    fromisoformat takes only 3 or 6). One it cannot read is an error, never "now" (that would let a conditional write through)"""
    if s is None:
        return now()
    s = str(s).strip().replace('Z', '+00:00')
    m = re.match(r'^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?([+-]\d{2}:\d{2})?$', s)
    if not m:
        raise ValueError('mock: not a time: %r' % s)
    frac = (m.group(2) or '')[:6].ljust(6, '0')
    return datetime.fromisoformat(m.group(1) + '.' + frac + (m.group(3) or '+00:00'))


def pg_ts(dt):
    dt = dt.astimezone(timezone.utc)
    base = dt.strftime('%Y-%m-%dT%H:%M:%S')
    if dt.microsecond:
        base += ('.%06d' % dt.microsecond).rstrip('0')
    return base + '+00:00'


class Cloud:
    def __init__(self):
        self.lk = threading.RLock()
        self.projects = {}      # id -> row
        self.ws = {}            # id -> row
        self.locks = {}         # (app, project) -> dict
        self.users = {}         # token -> {uid, name}
        self.log = []
        self.rules = []
        self.ttl = LOCK_TTL

    # ---------------------------------------------------------------- control from the test
    def user(self, token, uid, name):
        self.users[token] = {'uid': uid, 'name': name}

    def fail(self, match, status=500, times=None, delay=0.0, apply=False, who=None):
        r = {'re': re.compile(match), 'status': status, 'times': times, 'delay': delay, 'apply': apply, 'who': who, 'hits': 0}
        with self.lk:
            self.rules.append(r)
        return r

    def clear_fail(self):
        with self.lk:
            self.rules = []

    def row(self, pid):
        with self.lk:
            r = self.projects.get(pid)
            return json.loads(json.dumps(r, default=str)) if r else None

    def W(self, pid):
        r = self.row(pid)
        try:
            return r['data']['cabinets'][0]['W']
        except Exception:
            return None

    def rows(self):
        with self.lk:
            return {k: {'name': v['name'], 'deleted': v['deleted'], 'updated_at': pg_ts(v['updated_at']),
                        'W': (v['data'] or {}).get('cabinets', [{}])[0].get('W') if v['data'] and (v['data'] or {}).get('cabinets') else None}
                    for k, v in self.projects.items()}

    def lock_of(self, pid, app='builder'):
        with self.lk:
            l = self.locks.get((app, pid))
            if not l:
                return None
            return {'name': l['user_name'], 'device': l['device'], 'age': round((now() - l['seen_at']).total_seconds(), 1),
                    'fresh': (now() - l['seen_at']).total_seconds() < self.ttl}

    def age_lock(self, pid, sec, app='builder'):
        with self.lk:
            l = self.locks.get((app, pid))
            if l:
                l['seen_at'] = l['seen_at'] - timedelta(seconds=sec)

    def ws_data(self, wid):
        with self.lk:
            r = self.ws.get(wid)
            return json.loads(json.dumps(r['data'])) if r else None

    def entries(self, since=0, pat=None, who=None):
        with self.lk:
            out = [e for e in self.log if e['t'] >= since and (pat is None or re.search(pat, e['m'] + ' ' + e['path'])) and (who is None or e['who'] == who)]
        return out

    # ---------------------------------------------------------------- PostgREST-ish
    @staticmethod
    def match(row, q):
        """PostgREST horizontal filters: eq, neq, lt, lte, gt, gte, is, in — a timestamptz column compared as a time"""
        for k, vs in q.items():
            if k in ('select', 'order', 'limit', 'on_conflict'):
                continue
            for v in vs:
                op, _, arg = v.partition('.')
                val = row.get(k)
                if op == 'in':
                    items = [urllib.parse.unquote(x) for x in arg.strip('()').split(',')]
                    if str(val) not in items:
                        return False
                    continue
                if op == 'is':
                    want = {'true': True, 'false': False, 'null': None}[arg]
                    if val is not want:
                        return False
                    continue
                if isinstance(val, datetime):
                    a, b = val, parse_ts(arg)
                elif isinstance(val, bool):
                    a, b = val, arg == 'true'
                elif isinstance(val, (int, float)):
                    a, b = val, float(arg)
                else:
                    a, b = ('' if val is None else str(val)), arg
                if val is None and op not in ('eq', 'neq'):
                    return False
                res = {'eq': a == b, 'neq': a != b, 'lt': a < b, 'lte': a <= b, 'gt': a > b, 'gte': a >= b}.get(op)
                if res is None:
                    raise ValueError('mock: operator %s not supported' % op)
                if not res:
                    return False
        return True

    @staticmethod
    def project(row, q):
        sel = q.get('select', ['*'])[0].split(',')
        r = {}
        for c in sel:
            if c == '*':
                r.update(row)
            else:
                r[c] = row.get(c)
        for k, v in list(r.items()):
            if isinstance(v, datetime):
                r[k] = pg_ts(v)
        return r

    def get_table(self, table, q):
        src = self.projects if table == 'builder_projects' else self.ws if table == 'workspaces' else {}
        return [self.project(row, q) for row in src.values() if self.match(row, q)]

    def patch(self, table, q, body, user):
        """PATCH: the rows the filters match get the columns given; → those rows (after the change)"""
        src = self.projects if table == 'builder_projects' else self.ws if table == 'workspaces' else {}
        out = []
        for rid, row in src.items():
            if not self.match(row, q):
                continue
            for k, v in (body or {}).items():
                row[k] = parse_ts(v) if k == 'updated_at' else v
            if table == 'builder_projects':
                row['updated_by'] = user['uid']
            out.append(self.project(row, q))
        return out

    def upsert(self, table, body, user):
        rows = body if isinstance(body, list) else [body]
        src = self.projects if table == 'builder_projects' else self.ws if table == 'workspaces' else None
        if src is None:
            return
        for r in rows:
            rid = r.get('id')
            cur = src.get(rid)
            new = dict(cur) if cur else ({'id': rid, 'name': '', 'n': 0, 'data': None, 'deleted': False, 'updated_at': now(), 'updated_by': user['uid']}
                                         if table == 'builder_projects' else {'id': rid, 'data': None, 'updated_by': None, 'updated_at': now()})
            for k, v in r.items():
                new[k] = parse_ts(v) if k == 'updated_at' else v
            if table == 'builder_projects':
                new['updated_by'] = user['uid']
            src[rid] = new

    # ---------------------------------------------------------------- the lock functions (0019_project_locks.sql)
    def lock_view(self, l, uid):
        return {'ok': False, 'name': l['user_name'], 'title': l['title'], 'since': pg_ts(l['opened_at']), 'seen': pg_ts(l['seen_at']),
                'self': l['user_id'] == uid, 'idle_s': max(0, int((now() - l['seen_at']).total_seconds()))}

    def lock_open(self, a, user, force=None):
        key = (a['p_app'], a['p_project'])
        l = self.locks.get(key)
        prev = None
        f = a.get('p_force') if force is None else force
        if l and not (l['user_id'] == user['uid'] and l['device'] == a['p_device']) and (now() - l['seen_at']).total_seconds() < self.ttl:
            if not f:
                return self.lock_view(l, user['uid'])
            prev = self.lock_view(l, user['uid'])
        t = now()
        if l:
            same = l['user_id'] == user['uid'] and l['device'] == a['p_device']
            l.update({'user_id': user['uid'], 'user_name': user['name'], 'device': a['p_device'],
                      'title': (a.get('p_title') or l['title']), 'seen_at': t, 'opened_at': l['opened_at'] if same else t})
        else:
            self.locks[key] = {'user_id': user['uid'], 'user_name': user['name'], 'device': a['p_device'], 'title': a.get('p_title'), 'opened_at': t, 'seen_at': t}
        return {'ok': True, 'took_from': prev}

    def lock_beat(self, a, user):
        key = (a['p_app'], a['p_project'])
        l = self.locks.get(key)
        if l and l['user_id'] == user['uid'] and l['device'] == a['p_device']:
            l['seen_at'] = now()
            return {'ok': True}
        if l and (now() - l['seen_at']).total_seconds() < self.ttl:
            return self.lock_view(l, user['uid'])
        return self.lock_open(dict(a, p_title=None), user, force=False)

    def lock_close(self, a, user):
        key = (a['p_app'], a['p_project'])
        l = self.locks.get(key)
        if l and l['user_id'] == user['uid'] and l['device'] == a['p_device']:
            del self.locks[key]
        return None

    def lock_list(self, a, user):
        return [{'project': p, 'name': l['user_name'], 'self': l['user_id'] == user['uid'], 'since': pg_ts(l['opened_at'])}
                for (app, p), l in self.locks.items() if app == a['p_app'] and (now() - l['seen_at']).total_seconds() < self.ttl]


def make_handler(cloud):
    class H(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *a):
            pass

        def cors(self):
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'authorization,apikey,content-type,prefer,x-client-info,accept-profile,content-profile')
            self.send_header('Access-Control-Max-Age', '600')

        def reply(self, status, obj=None, raw=None):
            data = raw if raw is not None else (b'' if obj is None else json.dumps(obj).encode())
            self.send_response(status)
            self.cors()
            if data:
                self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            if data:
                self.wfile.write(data)

        def do_OPTIONS(self):
            self.send_response(204); self.cors(); self.send_header('Content-Length', '0'); self.end_headers()

        def do_GET(self): self.handle_any('GET')
        def do_POST(self): self.handle_any('POST')
        def do_PATCH(self): self.handle_any('PATCH')
        def do_DELETE(self): self.handle_any('DELETE')

        def handle_any(self, m):
            n = int(self.headers.get('Content-Length') or 0)
            raw = self.rfile.read(n) if n else b''
            u = urllib.parse.urlsplit(self.path)
            path = u.path
            q = urllib.parse.parse_qs(u.query, keep_blank_values=True)
            tok = (self.headers.get('Authorization') or '').replace('Bearer ', '')
            user = cloud.users.get(tok)
            who = user['name'] if user else 'anon'
            try:
                body = json.loads(raw) if raw else None
            except Exception:
                body = None
            info = ''
            if path.endswith('/builder_projects') and m == 'PATCH':
                r = body or {}
                info = json.dumps([[q.get('id', [''])[0], r.get('deleted'), r.get('updated_at'), ((r.get('data') or {}).get('cabinets') or [{}])[0].get('W') if r.get('data') else None, r.get('name')]], ensure_ascii=False)
            elif path.endswith('/builder_projects') and m == 'POST':
                info = json.dumps([[r.get('id'), r.get('deleted'), r.get('updated_at'), ((r.get('data') or {}).get('cabinets') or [{}])[0].get('W') if r.get('data') else None, r.get('name')] for r in (body if isinstance(body, list) else [body])], ensure_ascii=False)
            elif '/rpc/lock' in path:
                info = json.dumps({k: v for k, v in (body or {}).items() if k in ('p_project', 'p_force', 'p_device')})
            elif path.endswith('/workspaces') and m == 'POST':
                d = (body or {}).get('data') or {}
                info = '%s at=%s n=%s' % ((body or {}).get('id'), d.get('at'), len(d.get('v')) if isinstance(d.get('v'), list) else '-')
            entry = {'t': time.time(), 'who': who, 'm': m, 'path': path.replace('/rest/v1/', '') + ('?' + u.query if u.query else ''), 'status': None, 'info': info}
            # injected failure?
            rule = None
            with cloud.lk:
                for r in cloud.rules:
                    if r['who'] and r['who'] != who:
                        continue
                    if r['re'].search(m + ' ' + entry['path']) and (r['times'] is None or r['hits'] < r['times']):
                        r['hits'] += 1; rule = r; break
            if rule and rule['delay']:
                time.sleep(rule['delay'])
            if rule and rule['status'] is None:   # only slow
                rule = None
            if rule and not rule['apply']:
                entry['status'] = rule['status']
                with cloud.lk:
                    cloud.log.append(entry)
                if rule['status'] == 0:
                    try:
                        self.connection.shutdown(socket.SHUT_RDWR)
                    except Exception:
                        pass
                    self.close_connection = True
                    return
                return self.reply(rule['status'], {'message': 'injected %d' % rule['status'], 'code': 'X'})
            status, out = 200, None
            with cloud.lk:
                if path.startswith('/auth/v1/logout'):
                    status = 204
                elif path.startswith('/auth/v1/token'):
                    status, out = 400, {'error': 'invalid_grant'}
                elif path.startswith('/rest/v1/'):
                    rest = path[len('/rest/v1/'):]
                    if rest == 'rpc/pin_people':
                        out = []
                    elif not user:
                        status, out = 401, {'code': 'PGRST301', 'message': 'JWT expired'}
                    elif rest.startswith('rpc/'):
                        fn = rest[4:]
                        if fn == 'workshop_me':
                            out = [{'display_name': user['name'], 'role': 'worker', 'areas': None}]
                        elif fn == 'lock_open':
                            out = cloud.lock_open(body, user)
                        elif fn == 'lock_beat':
                            out = cloud.lock_beat(body, user)
                        elif fn == 'lock_close':
                            cloud.lock_close(body, user); status = 204
                        elif fn == 'lock_list':
                            out = cloud.lock_list(body, user)
                        else:
                            out = []
                    else:
                        table = rest.split('?')[0]
                        if m == 'GET':
                            out = cloud.get_table(table, q)
                        elif m == 'POST':
                            pref = self.headers.get('Prefer') or ''
                            if table in ('builder_projects', 'workspaces'):
                                rows_in = body if isinstance(body, list) else [body]
                                src = cloud.projects if table == 'builder_projects' else cloud.ws
                                if 'ignore-duplicates' in pref:
                                    rows_in = [r for r in rows_in if r.get('id') not in src]
                                elif 'merge-duplicates' not in pref:
                                    if any(r.get('id') in src for r in rows_in):
                                        status, out = 409, {'message': 'duplicate key'}
                                if status == 200:
                                    cloud.upsert(table, rows_in, user); status = 201
                                    if 'return=representation' in pref:
                                        out = [cloud.project(src[r.get('id')], q) for r in rows_in]
                            else:
                                status = 201
                        elif m == 'PATCH' and table in ('builder_projects', 'workspaces'):
                            pref = self.headers.get('Prefer') or ''
                            got = cloud.patch(table, q, body, user)
                            if 'return=representation' in pref:
                                out = got
                            else:
                                status = 204
                            entry['info'] = (entry['info'] or '') + ' rows=%d' % len(got)
                        else:
                            status = 204
                else:
                    status, out = 404, {'message': 'no such path'}
            if rule and rule['apply']:   # done, but the answer is an error (a timeout after the write, a proxy's 502)
                entry['status'] = rule['status'] or 'drop'
                with cloud.lk:
                    cloud.log.append(entry)
                if rule['status'] == 0:
                    try:
                        self.connection.shutdown(socket.SHUT_RDWR)
                    except Exception:
                        pass
                    self.close_connection = True
                    return
                return self.reply(rule['status'], {'message': 'injected %d after the write' % rule['status']})
            entry['status'] = status
            with cloud.lk:
                cloud.log.append(entry)
            self.reply(status, out)
    return H


class Server(ThreadingHTTPServer):
    def handle_error(self, request, client_address):   # a browser closing its connection (a page gone) is not an error
        import sys
        if isinstance(sys.exc_info()[1], (ConnectionResetError, BrokenPipeError, ConnectionAbortedError)):
            return
        super().handle_error(request, client_address)


def start(port=0):
    cloud = Cloud()
    srv = Server(('127.0.0.1', port), make_handler(cloud))
    srv.daemon_threads = True
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    cloud.port = srv.server_address[1]
    cloud.srv = srv
    return cloud
