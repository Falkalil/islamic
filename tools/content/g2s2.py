import glob, os, runpy
_L = []
for _f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'g2s2_parts', '*.py'))): _L += runpy.run_path(_f)['P']
G2s2 = dict(front=[], units=[], lessons=_L)
