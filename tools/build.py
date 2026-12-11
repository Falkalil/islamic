#!/usr/bin/env python3
"""يبني مجلد الكتاب gradeN من: صفحات PDF المرسومة + content/gN.py + tools/shell + tools/lessons_src.
الاستعمال: python3 tools/build.py 1 2 3"""
import sys, os, re, json, shutil, subprocess, glob, importlib.util, tempfile
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'tools'); SH = os.path.join(T, 'shell'); LS = os.path.join(T, 'lessons_src')
SRC = '/home/claude/src'
PDF = {'1s2': 'g1s2.pdf', '2s2': 'g2s2.pdf', '3s2': 'g3s2.pdf', '4s2': 'g4full.pdf', '5s2': 'g5full.pdf', '6s2': 'g6full.pdf', 1: 'اسلامية_أولى_الفصل_الأول.pdf', 2: 'اسلامية_ثاني_الفصل_الأول.pdf', 3: 'اسلامية_ثالث_الفصل_الأول.pdf', 4: 'g4full.pdf', 5: 'g5full.pdf', 6: 'g6full.pdf'}
OFFS = {'4s2': 125, '5s2': 173, '6s2': 137}
ORD = {1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع', 5: 'الخامس', 6: 'السادس'}
COL = {'التوحيد': '#0f8a6a', 'الفقه والسلوك': '#d9701a', 'مقرر القرآن الكريم': '#1d6fb8', 'الحديث والسيرة': '#7a3fb0', 'الفقه': '#d9701a'}

def load(n):
    sp = importlib.util.spec_from_file_location(f'g{n}', os.path.join(T, 'content', f'g{n}.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    G = getattr(m, f'G{n}'); sp2 = importlib.util.spec_from_file_location('fixes', os.path.join(T, 'content', 'fixes.py')); fx = importlib.util.module_from_spec(sp2); sp2.loader.exec_module(fx)
    sp3 = importlib.util.spec_from_file_location('fx_data', os.path.join(T, 'content', f'fix_g{n}.py'))
    if os.path.exists(os.path.join(T, 'content', f'fix_g{n}.py')): m3 = importlib.util.module_from_spec(sp3); sp3.loader.exec_module(m3); fx.RECT.update(m3.RECT); fx.TYPE.update(getattr(m3, 'TYPE', {})); fx.TEXT.update(getattr(m3, 'TEXT', {})); fx.ADD.update(getattr(m3, 'ADD', {}))
    fx.apply(n, G['lessons']); return G

def wr(p, s, mode='w'):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f: f.write(s)

def crop(n, p, box, out):
    n = n if str(n).endswith('s2') else int(str(n)[0])
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['pdftoppm', '-f', str(p), '-l', str(p), '-r', '300', '-png', os.path.join(SRC, PDF[n]), d + '/x'], check=True)
        f = glob.glob(d + '/x*.png')[0]; im = Image.open(f).convert('RGB')
    w, h = im.size; c = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    if c.width > 1100: c = c.resize((1100, int(c.height * 1100 / c.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(out), exist_ok=True); c.save(out, 'WEBP', quality=82)

def build(n):
    tag = str(n); g = int(tag[0]); s2 = tag.endswith('s2'); OFF = OFFS.get(tag, 1)
    G = load(n); out = os.path.join(ROOT, f'grade{g}-s2' if s2 else f'grade{n}'); pages = len(glob.glob(out + '/pages/*.webp'))
    LZ = sorted(G['lessons'], key=lambda l: l['frm'])
    ids = [l['id'] for l in LZ]; assert len(ids) == len(set(ids)), 'معرّفات مكرّرة'
    for a, b in zip(LZ, LZ[1:]): assert a['to'] < b['frm'], f'تداخل {a["id"]} {b["id"]}'
    assert LZ[-1]['to'] - (OFF - 1) <= pages, 'صفحات أكثر من المرسوم'
    title = f'الدراسات الإسلامية – الصف {ORD[g]} الابتدائي – ' + (('الفصل الدراسي الثاني · الجزء الثاني' if g >= 4 else 'الفصل الدراسي الثاني') if s2 else 'الفصل الدراسي الأول')
    # ── الصدفة
    for d in ('fonts', 'lessons/fonts'):
        shutil.rmtree(os.path.join(out, d), ignore_errors=True); shutil.copytree(os.path.join(SH, d), os.path.join(out, d))
    H = open(os.path.join(SH, 'index.html'), encoding='utf-8').read()
    H = re.sub(r'<title>.*?</title>', f'<title>{title} – كتاب تفاعلي</title>', H, count=1).replace('book.islamic7.local', 'book.arb6.local').replace('islamic7', f'islamic{n}')
    wr(os.path.join(out, 'index.html'), H)
    for f in ('app', 'lesson', 'practice', 'offline', 'pen'):
        s = open(os.path.join(SH, 'js', f + '.js'), encoding='utf-8').read().replace('islamic7', f'islamic{n}')
        if f == 'offline': s = s.replace(f"'islamic{n}-book-v2'", f"'islamic{n}-book-v1'")
        if f == 'practice':
            s = s.replace("['🔊 استمع إلى النص', () => opt.open(LESSONS[0], 'read')], ", '')
        wr(os.path.join(out, 'js', f + '.js'), s)
    # ── data.js
    toc = [{'t': 'المقدّمة', 'items': [['الغلاف', 1]]}]
    cur = None
    for l in LZ:
        if l['id'] == 'q0': toc.append({'t': 'مقرر القرآن الكريم', 'items': [[l['title'], l['frm'], '']]}); continue
        if cur is None or cur['t'] != l['sec']: cur = {'t': l['sec'], 'items': []}; toc.append(cur)
        cur['items'].append([l['title'], l['frm'], '' if l.get('kind') == 'open' else 'ch'])
    lessons = [{'id': l['id'], 'title': l['title'], 'short': l['title'], 'from': l['frm'], 'to': l['to'], 'kind': 'lesson', 'ch': 1, 'color': COL.get(l['sec'], '#12805c')} for l in LZ]
    wr(os.path.join(out, 'js/data.js'), '// بيانات الكتاب التفاعلي (مولَّد بـ tools/build.py)\nexport const BOOK = ' + json.dumps({'title': title, 'pages': pages, 'w': 1000, 'h': 1200}, ensure_ascii=False) + ';\nexport const toPdf = p => p - ' + str(OFF - 1) + ';\nexport const toPrinted = n => n + ' + str(OFF - 1) + ';\nexport const MODELS = [];\nexport const TOC = ' + json.dumps(toc, ensure_ascii=False, indent=1) + ';\nexport const LESSONS = ' + json.dumps(lessons, ensure_ascii=False, indent=1) + ';\n')
    # ── تطبيق الدروس
    shutil.copy(os.path.join(LS, 'index.html'), os.path.join(out, 'lessons/index.html')); shutil.copy(os.path.join(LS, 'app.js'), os.path.join(out, 'lessons/app.js'))
    shutil.rmtree(os.path.join(out, 'lessons/crops'), ignore_errors=True)
    LD = []
    for l in LZ:
        txt = []
        for i, t in enumerate(l.get('txt', [])):
            typ, cap, pg, box, text = t; rel = f'crops/{l["id"]}_{i}.webp'
            crop(n, pg, box, os.path.join(out, 'lessons', rel)); txt.append({'t': typ, 'cap': cap, 'p': pg, 'img': rel, 'text': text})
        LD.append({'id': l['id'], 'sec': l['sec'], 'unit': l.get('unit', ''), 'title': l['title'], 'frm': l['frm'], 'to': l['to'], 'kind': l.get('kind', 'lesson'), 'pts': l.get('pts', []), 'txt': txt,
                   'mcq': [{'q': q, 'o': o, 'a': a} for q, o, a in l.get('mcq', [])], 'tf': [{'s': s, 'v': v} for s, v in l.get('tf', [])], 'match': [list(m) for m in l.get('match', [])], 'order': l.get('order')})
    wr(os.path.join(out, 'lessons/data.js'), 'window.LD=' + json.dumps({'grade': n, 'title': title, 'lessons': LD}, ensure_ascii=False) + ';')
    # ── أيقونات من غلاف الكتاب
    cv = Image.open(os.path.join(out, 'pages/1.webp')).convert('RGB'); s = min(cv.size); sq = cv.crop(((cv.width - s) // 2, 0, (cv.width + s) // 2, s))
    for nm, px in (('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180)): sq.resize((px, px), Image.LANCZOS).save(os.path.join(out, nm))
    # ── manifest / sw / precache
    wr(os.path.join(out, 'manifest.webmanifest'), json.dumps({'name': title + ' – كتاب تفاعلي', 'short_name': f'إسلامية {g}ابتدائي' + (' ف٢' if s2 else ''), 'lang': 'ar', 'dir': 'rtl', 'start_url': './index.html', 'scope': './', 'display': 'standalone', 'orientation': 'any', 'background_color': '#1c1a14', 'theme_color': '#0f5a4a', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any maskable'}, {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]}, ensure_ascii=False))
    core = ['./', './index.html', './manifest.webmanifest', './precache.json', './fonts/tajawal.css', './fonts/amiri-quran.woff2'] + [f'./js/{f}.js' for f in ('app', 'data', 'lesson', 'offline', 'practice', 'pen')] + ['./lessons/index.html', './lessons/app.js', './lessons/data.js', './lessons/fonts/tajawal.css', './lessons/fonts/amiri-quran.woff2']
    sw = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sw_template.js'), encoding='utf-8').read().replace('__CACHE__', f'islamic{n}-book-v1').replace('__CORE__', json.dumps(core))
    wr(os.path.join(out, 'sw.js'), sw)
    pre = []
    for dp, _, fs in os.walk(out):
        for f in fs:
            r = './' + os.path.relpath(os.path.join(dp, f), out).replace(os.sep, '/')
            if r not in ('./sw.js', './precache.json') and r not in core: pre.append(r)
    pre.sort(); wr(os.path.join(out, 'precache.json'), json.dumps(pre))
    print(f'{out}: pages={pages} lessons={len(LZ)} crops={sum(len(l["txt"]) for l in LD)} precache={len(pre)}')

if __name__ == '__main__':
    for a in sys.argv[1:] or ['1', '2', '3', '4', '5', '6']: build(a if 's' in a else int(a))
