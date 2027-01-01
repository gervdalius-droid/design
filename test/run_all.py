#!/usr/bin/env python3
"""Run the checks of builder2:  python3 test/run_all.py [--full]

  build      python3 build.py --check
  engine     the live engine's own regression tests, run in headless Chrome (tools/jsrun.py), and the
             geometry / holes / drawers / English / room / sheet checks on the engine as shipped (with its patches)
  golden     same project → same parts and .XXL programs in the live snapshot and in the new build
  ui         test/ui/*_test.py (the new interface, driven through the browser)
--full adds the slow engine tests (align_cols, about six minutes).
"""
import glob, os, subprocess, sys, time
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = 'src/lib/engine.js'
ENGINE = [['compare_ref.js'], ['align_check.js'], ['align_manual.js'], ['align_mixed.js'], ['ops_check2.js'], ['fuzz_check.js', E],
          ['legs_check.js'], ['fronts_check.js'], ['post_check.js'], ['geom_check.js'], ['feet_check.js', E], ['box_check.js', E], ['led_check.js', E]]
FULL = [['align_cols.js']]
S, ROOM, DRW = 'scratch/engine/engine.js', 'scratch/engine/room.js', 'scratch/engine/drawings.js'   # as the page runs them (tools/patched_engine.py)
SHIPPED = [['geo_check.js', S], ['ops_check.js', S], ['clash_check.js', S], ['bottom_inside.js', S], ['ball_check.js', S], ['under_check.js', S],
           ['warn_en_check.js', S], ['drill_check.js', S], ['side_check.js', S, ROOM], ['openings_check.js', S, ROOM, DRW], ['sheet_overflow_check.js', S, ROOM, DRW],
           ['drawings_check.js', S, ROOM, DRW, 'scratch/engine/drw'], ['round_check.js', S, ROOM, DRW, 'scratch/engine/partdrw.js'], ['grip_check.js', S], ['model_check.js', S], ['hand_check.js', S], ['rebate_check.js', S, ROOM, DRW], ['hdf_check.js', S], ['follow_check.js', S]]

def run(name, cmd):
    t = time.time(); p = subprocess.run(cmd, cwd=R, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    ok = p.returncode == 0
    last = [l for l in p.stdout.strip().split('\n') if l.strip() and 'favicon' not in l and 'Failed to load resource' not in l][-1:] or ['']
    print('%-4s %-44s %5.1fs  %s' % ('ok' if ok else 'FAIL', name, time.time() - t, last[0][:150]))
    if not ok: print('\n'.join('      ' + l for l in p.stdout.strip().split('\n')[-25:]))
    return ok

def main():
    res = [run('build', [sys.executable, 'build.py', '--check'])]
    res.append(run('engine (patched) written', [sys.executable, 'tools/patched_engine.py']))   # the engine as the page runs it, for the tests of the engine patches
    res.append(run('engine/space_check.js', [sys.executable, 'tools/jsrun.py', 'test/engine/space_check.js', 'scratch/engine/engine.js']))
    res.append(run('engine/box_fronts_check.js', [sys.executable, 'tools/jsrun.py', 'test/engine/box_fronts_check.js', 'scratch/engine/engine.js']))   # doors / drawers on a construction's openings, as shipped
    for t in SHIPPED:   # the engine, room and drawings with their patches: geometry, holes, drawers, English, rooms, sheets
        res.append(run('engine/%s (shipped)' % t[0], [sys.executable, 'tools/jsrun.py', 'test/engine/' + t[0]] + t[1:]))
    for t in ENGINE + (FULL if '--full' in sys.argv else []):
        res.append(run('engine/' + t[0], [sys.executable, 'tools/jsrun.py', 'test/engine/' + t[0]] + t[1:]))
    res.append(run('golden', [sys.executable, 'test/ui/golden_test.py']))
    for f in sorted(glob.glob(os.path.join(R, 'test/ui/*_test.py'))):
        if os.path.basename(f) == 'golden_test.py': continue
        res.append(run('ui/' + os.path.basename(f), [sys.executable, f]))
    print('\n%d passed, %d failed' % (sum(res), len(res) - sum(res)))
    sys.exit(0 if all(res) else 1)

if __name__ == '__main__':
    main()
