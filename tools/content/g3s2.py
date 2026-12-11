import glob, os, runpy
_L = []
for _f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'g3s2_parts', '*.py'))): _L += runpy.run_path(_f)['P']
G3s2 = dict(front=[], units=[], lessons=_L)
