# Projects and saving as in a standard program (src/ui/15-file.js, docs/SAVING.md): the project list (dbKurejas.lib) — and the
# cloud, which follows it — changes only on Save / Save as. The live app also wrote the open project to the list whenever one
# left it (Home, "new project", opening another, the Back button); those writes go. Opening another project while the open one
# has unsaved changes asks first (15-file.js catches the clicks; the Back button asks here). The working copy
# (dbKurejas.current) is still kept after every change, as before.
PATCHES = [
    # the versions window behaves as the other dialogs (15-file.js nvfVerFocus): the focus goes into it and back
    ('app', "function verClose() { VD.pid = null; var el = document.getElementById('verdlg'); if (el) el.remove(); }",
            "function verClose() { VD.pid = null; var el = document.getElementById('verdlg'); if (el) el.remove(); nvfVerBack(); }"),
    ('app', "el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);",
            "el.setAttribute('aria-modal', 'true'); NVF_VERB = document.activeElement; document.body.appendChild(el);"),
    ('app', "  el.innerHTML = h + '</div></div>';",
            "  var vf = document.activeElement && el.contains(document.activeElement) && document.activeElement.id ? '#' + document.activeElement.id : null;\n  el.innerHTML = h + '</div></div>'; nvfVerFocus(el, vf);"),
    ('app', "    case 'home': if (S.proj) { clearTimeout(libTimer); libSave(); } S.home = true; S.confirm = null; window.scrollTo(0, 0); break;",
            "    case 'home': S.home = true; S.confirm = null; window.scrollTo(0, 0); break;   /* builder2: the working copy stays as it is (15-file.js) */"),
    ('app', "    case 'pnew': if (S.proj) { clearTimeout(libTimer); libSave(); VER.flush(); } S.home = true;",
            "    case 'pnew': if (S.proj) VER.flush(); S.home = true;"),
    ('app', "if (rec) { if (S.proj && S.proj.id !== rec.id) { clearTimeout(libTimer); libSave(); VER.flush(); } openProject(rec.data); } break; }",
            "if (rec) { if (S.proj && S.proj.id !== rec.id) VER.flush(); openProject(rec.data); } break; }   /* unsaved changes were asked about first (15-file.js) */"),
    ('app', "    get: function () { return S.home || !S.proj ? { h: 1 }",
            "    get: function () { var bk = nvfBackView(); if (bk) return bk;   /* builder2: Back held by the question (15-file.js) */\n      return S.home || !S.proj ? { h: 1 }"),
    ('app', "      if (!v) return;\n      if (v.h) {",
            "      if (!v) return;\n      nvfBackDrop();   /* builder2: another Back / Forward while the question for one is open: that question goes */\n      if (v.h) {"),
    ('app', "      if (v.h) { if (S.proj) { clearTimeout(libTimer); libSave(); } S.home = true; S.confirm = null; }",
            "      if (v.h) { S.home = true; S.confirm = null; }"),
    ('app', "          if (S.proj) { clearTimeout(libTimer); libSave(); VER.flush(); }\n          openProject(rec.data);",
            "          if (S.proj && nvfDirty()) { NVF.bk = { v: v, hs: history.state, d: NVF.popDir }; nvfLeave(function () { NVF.bk = null; VER.flush(); openProject(nvfWcGet(rec.id) || rec.data); S.home = false; S.tab = v.t || 'cab'; S.sel = v.s || 0; S.picking = !!v.k; S.drwOpen = v.d; S.confirm = null; S.iso = null; render(); window.scrollTo(0, 0); }, nvfBackCancel); return; }   /* builder2: unsaved changes ask first (15-file.js nvfBackView); its own unsaved changes open */\n"
            "          if (S.proj) VER.flush();\n          openProject(nvfWcGet(rec.id) || rec.data);"),
    # versions one at a time: two snapshots of a project at once (the changes not saved, then the flush of the project being
    # left) both read the same list, and the second one's write took the first one away
    ('app', "  function snap(p, label, why) {\n    if (!p || !p.id || !(p.cabinets || []).length && !label) return Promise.resolve(null);",
            "  var chain = Promise.resolve();   /* builder2: one at a time (file_patches.py) */\n"
            "  function snap(p, label, why) { var d = p && p.id ? clone(p) : p, r = chain.then(function () { return snap1(d, label, why); }); chain = r.catch(function () {}); return r; }\n"
            "  function snap1(p, label, why) {\n    if (!p || !p.id || !(p.cabinets || []).length && !label) return Promise.resolve(null);"),
    # a number typed into a field was kept as its text ("650") until the field was left (then 650): Save between the two, and
    # leaving the field brought the dot back; each typed number was two undo steps. Text that is exactly a number is that number
    ('app', "assign(bind, bind.indexOf('s.') === 0 ? nv : el.value); }",
            "assign(bind, bind.indexOf('s.') === 0 || String(nv) === String(el.value).trim() ? nv : el.value); }   /* builder2: a number, as when the field is left (file_patches.py) */"),
    # the versions window merges a version's own copy and the cloud's copy of it; two different versions kept in the same second
    # (the changes not saved, then the saved project) were merged too, and the one "Neišsaugoti" promised was not shown
    ('app', "        var k = Math.round(v.at / 1000); if (seen[k] || !v.data) return; seen[k] = 1; out.push(v); });",
            "        var k = Math.round(v.at / 1000) + '|' + (v.body || ''); if (seen[k] || !v.data) return; seen[k] = 1; out.push(v); });   /* builder2: the same version only (file_patches.py) */"),
    # a version restored into the open project replaces the working copy; Save writes it (the state before is kept as a version)
    ('app', "      if (isOpen) { var tab0 = S.tab; openProject(np); S.tab = tab0; libSave(); }",
            "      if (isOpen) { var tab0 = S.tab; NV.hist.at = 0; openProject(np); S.tab = tab0; save(); }   /* builder2: the working copy — Save writes it; one undo step (15-file.js) */"),
    # a version restored into a project that is not open: its unsaved changes kept elsewhere would hide it — they become a version first
    ('app', "      else libSet([libRec(np)].concat(lib().filter(function (r) { return r.id !== pid; })));",
            "      else { var w0 = typeof nvfWcGet === 'function' ? nvfWcGet(pid) : null; if (w0) { VER.snap(w0, '', L('neišsaugoti pakeitimai', 'changes not saved')); nvfWcDrop(pid); }   /* builder2 (15-file.js) */\n"
            "        libSet([libRec(np)].concat(lib().filter(function (r) { return r.id !== pid; }))); }"),
]
