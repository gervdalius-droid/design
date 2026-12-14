#!/usr/bin/env python3
"""Write the engine as the page runs it (src/lib/engine.js + every engine patch) for the engine tests,
and beside it room.js, drawings.js and partdrw.js with their patches (the tests that draw take them).

    python3 tools/patched_engine.py [out]        default: scratch/engine/engine.js
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import build
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'scratch', 'engine', 'engine.js')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(build.patched('engine', build.rd('src/lib/engine.js')))
for m in ('room', 'drawings', 'partdrw'):   # partdrw: the part sheets (round_check.js draws them)
    open(os.path.join(os.path.dirname(out), m + '.js'), 'w', encoding='utf-8').write(build.patched(m, build.rd('src/lib/%s.js' % m)))
print(out)
