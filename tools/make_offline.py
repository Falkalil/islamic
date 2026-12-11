#!/usr/bin/env python3
"""ينتج نسخة «دون إنترنت» بملف HTML واحد: python3 tools/make_offline.py N  ->  download/islamicN-s1.html"""
import sys, os, re, json, base64, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def b64(p, mime): return f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def css_inline(d, css):
    s = open(os.path.join(d, css), encoding='utf-8').read()
    return re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(' + b64(os.path.join(d, 'fonts' if 'lessons' not in d else 'fonts', m.group(1).strip('\'"')), 'font/woff2') + ')', s)
def strip_exports(s): return re.sub(r'^export\s+', '', s, flags=re.M)
def build(n):
    t = str(n); s2 = t.endswith('s2'); G = os.path.join(ROOT, f'grade{t[0]}-s2' if s2 else f'grade{n}'); out = os.path.join(ROOT, 'download', f'islamic{t[0]}-s2.html' if s2 else f'islamic{n}-s1.html'); os.makedirs(os.path.dirname(out), exist_ok=True)
    rd = lambda p: open(os.path.join(G, p), encoding='utf-8').read()
    # حزمة JS
    data = strip_exports(rd('js/data.js')); lesson = strip_exports(rd('js/lesson.js')); prac = strip_exports(rd('js/practice.js'))
    app = re.sub(r"^import .*?;\s*$", '', rd('js/app.js'), flags=re.M)
    js = ('(()=>{const __d=(()=>{' + data + ';return {BOOK,TOC,LESSONS,toPdf,toPrinted,MODELS}})();const {BOOK,TOC,LESSONS:LZ,toPdf,toPrinted,MODELS}=__d;'
          'const {initLessons}=(()=>{' + lesson + ';return {initLessons}})();const {initPractice}=(()=>{' + prac + ';return {initPractice}})();' + app + '})();')
    # صور الصفحات
    imgs = {f'pages/{os.path.basename(p)}': b64(p, 'image/webp') for p in glob.glob(os.path.join(G, 'pages', '*.webp'))}
    # صفحة الدروس
    L = rd('lessons/index.html')
    L = L.replace('<link rel="stylesheet" href="fonts/tajawal.css">', '<style>' + css_inline(os.path.join(G, 'lessons', 'fonts'), 'tajawal.css').replace('url(data', 'url(data') + '</style>') if False else L
    lf = os.path.join(G, 'lessons', 'fonts'); lcss = open(os.path.join(lf, 'tajawal.css'), encoding='utf-8').read()
    lcss = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(' + b64(os.path.join(lf, m.group(1).strip('\'"')), 'font/woff2') + ')', lcss)
    crops = {f'crops/{os.path.basename(p)}': b64(p, 'image/webp') for p in glob.glob(os.path.join(G, 'lessons', 'crops', '*.webp'))}
    L = L.replace('<link rel="stylesheet" href="fonts/tajawal.css">', '<style>' + lcss + '</style>')
    L = L.replace('<script src="data.js"></script>', '<script>window.__CROP=' + json.dumps(crops) + ';' + open(os.path.join(G, 'lessons', 'data.js'), encoding='utf-8').read() + '</script>')
    L = L.replace('<script src="app.js"></script>', '<script>' + open(os.path.join(G, 'lessons', 'app.js'), encoding='utf-8').read().replace('</script', '<\\/script') + '</script>')
    # الصفحة الرئيسية
    H = rd('index.html'); ff = os.path.join(G, 'fonts'); css = open(os.path.join(ff, 'tajawal.css'), encoding='utf-8').read()
    css = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(' + b64(os.path.join(ff, m.group(1).strip('\'"')), 'font/woff2') + ')', css)
    H = H.replace('<link href="fonts/tajawal.css" rel="stylesheet">', '<style>' + css + '</style>')
    H = re.sub(r'<link rel="manifest"[^>]*>\n?', '', H)
    icon = b64(os.path.join(G, 'icon-192.png'), 'image/png')
    H = re.sub(r'<link rel="apple-touch-icon"[^>]*>', f'<link rel="apple-touch-icon" href="{icon}">', H); H = re.sub(r'<link rel="icon"[^>]*>', f'<link rel="icon" type="image/png" href="{icon}">', H)
    tail = ('<script>window.__IMG=' + json.dumps(imgs) + ';window.__LESSON_HTML=' + json.dumps(L).replace('</', '<\\/') + ';try{window.__LESSON_URL=URL.createObjectURL(new Blob([window.__LESSON_HTML],{type:"text/html"}))}catch(e){}</script>'
            '<script>' + js.replace('</script', '<\\/script') + '</script><script>' + rd('js/offline.js').replace('</script', '<\\/script') + '</script><script>/*pen*/' + rd('js/pen.js').replace('</script', '<\\/script') + '</script>')
    H = H.replace('<script type="module" src="js/app.js"></script>\n<script src="js/offline.js"></script>\n<script src="js/pen.js"></script>', tail)
    assert 'src="js/' not in H, 'بقيت سكربتات خارجية'
    open(out, 'w', encoding='utf-8').write(H); print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')
if __name__ == '__main__':
    for a in sys.argv[1:] or ['1', '2', '3']: build(a if 's' in a else int(a))
