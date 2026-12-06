# -*- coding: utf-8 -*-
"""스트립 생성 러너 — python3 gen.py <name> [<name>...]"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spec import prompt

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = os.path.join(ROOT, 'tools/anim/strips')
for name in sys.argv[1:]:
    out = os.path.join(GEN, name + '_strip.png')
    if os.path.exists(out) and '--force' not in sys.argv:
        print('skip', name, '(exists)')
        continue
    p = prompt(name)
    r = subprocess.run(['images', p, '--edit', os.path.join('tools/anim/strips', '%s_crop.png' % name),
                        '--out', os.path.join('tools/anim/strips', '%s_strip.png' % name)],
                       cwd=ROOT, capture_output=True, text=True)
    ok = '"ok": true' in r.stdout
    print(('OK  ' if ok else 'FAIL') + ' ' + name + ' ' + r.stdout.strip()[:120] + r.stderr.strip()[:200])
