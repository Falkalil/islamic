import glob, os, runpy
_L = []
for _f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'g5s2_parts', '*.py'))): _L += runpy.run_path(_f)['P']
G5s2 = dict(front=[], units=[], lessons=_L)
