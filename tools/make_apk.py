#!/usr/bin/env python3
"""يبني APK موقّعًا: python3 tools/make_apk.py N KEYSTORE.p12 PASSWORD_FILE RESIGN.py
القالب tools/apk_base.apk (غلاف WebView بلا أصول)؛ تُستبدل الحزمة sa.ism7.book بـ sa.islN.book والاسم والأصول. المفتاح لا يُحفظ في المستودع."""
import sys, os, re, struct, zipfile, hashlib, zlib, subprocess, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LABEL = {'1s2': 'إسلامية ١ ف٢', '2s2': 'إسلامية ٢ ف٢', '3s2': 'إسلامية ٣ ف٢', '4s2': 'إسلامية ٤ ف٢', '5s2': 'إسلامية ٥ ف٢', '6s2': 'إسلامية ٦ ف٢', 1: 'إسلامية ١ ابتدائي', 2: 'إسلامية ٢ ابتدائي', 3: 'إسلامية ٣ ابتدائي', 4: 'إسلامية ٤ ابتدائي', 5: 'إسلامية ٥ ابتدائي', 6: 'إسلامية ٦ ابتدائي'}
def tok(n): n = str(n); return f'i{n[0]}s2' if n.endswith('s2') else f'isl{n}'
def patch_dex(d, n):
    d = bytearray(d.replace(b'ism7', tok(n).encode()))
    d[12:32] = hashlib.sha1(bytes(d[32:])).digest(); struct.pack_into('<I', d, 8, zlib.adler32(bytes(d[12:])) & 0xffffffff); return bytes(d)
def patch_utf16(b, n): return b.replace('ism7'.encode('utf-16le'), tok(n).encode('utf-16le'))
def patch_arsc(b, n, label):
    b = bytearray(patch_utf16(bytes(b), n)); P = 12
    t, hs, size = struct.unpack_from('<HHI', b, P); cnt, sc, flags, ss, st = struct.unpack_from('<IIIII', b, P + 8)
    assert flags & 0x100 and cnt == 4 and sc == 0
    offs = list(struct.unpack_from('<4I', b, P + 28)); base = P + ss
    lab = label.encode('utf-8'); nl = len(label)
    enc = (bytes([nl]) if nl < 128 else bytes([0x80 | nl >> 8, nl & 255])) + (bytes([len(lab)]) if len(lab) < 128 else bytes([0x80 | len(lab) >> 8, len(lab) & 255])) + lab + b'\0'
    strings = bytes(b[base:base + offs[3]]) + enc; strings += b'\0' * ((4 - len(strings) % 4) % 4)
    newpool = bytes(b[P:P + 28]) + bytes(b[P + 28:P + 44]) + strings
    npool = bytearray(newpool); struct.pack_into('<I', npool, 4, len(npool))
    out = bytearray(b[:P]) + npool + bytes(b[P + size:]); struct.pack_into('<I', out, 4, len(out)); return bytes(out)
def main():
    n = sys.argv[1] if sys.argv[1].endswith('s2') else int(sys.argv[1]); ks, pwf, resign = sys.argv[2:5]; pw = open(pwf).read().strip()
    G = os.path.join(ROOT, f'grade{str(n)[0]}-s2' if str(n).endswith('s2') else f'grade{n}'); base = zipfile.ZipFile(os.path.join(ROOT, 'tools', 'apk_base.apk'))
    tmp = tempfile.mkdtemp(); un = os.path.join(tmp, 'un.apk')
    with zipfile.ZipFile(un, 'w') as z:
        for i in base.infolist():
            d = base.read(i.filename)
            if i.filename == 'classes.dex': d = patch_dex(d, n)
            elif i.filename == 'AndroidManifest.xml': d = patch_utf16(d, n)
            elif i.filename == 'resources.arsc': d = patch_arsc(d, n, LABEL[n])
            zi = zipfile.ZipInfo(i.filename, (1980, 1, 1, 0, 0, 0)); zi.compress_type = i.compress_type; z.writestr(zi, d)
        for dp, _, fs in os.walk(G):
            for f in sorted(fs):
                p = os.path.join(dp, f); rel = 'assets/' + os.path.relpath(p, G).replace(os.sep, '/')
                zi = zipfile.ZipInfo(rel, (1980, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_STORED if f.endswith(('.webp', '.woff2', '.png')) else zipfile.ZIP_DEFLATED
                z.writestr(zi, open(p, 'rb').read())
    out = os.path.join(ROOT, 'download', (f'islamic{str(n)[0]}-s2.apk' if str(n).endswith('s2') else f'islamic{n}.apk')); os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run([sys.executable, resign, un, out, ks, pw], check=True); print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')
main()
