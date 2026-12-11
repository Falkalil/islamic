(() => {
'use strict';
const D = window.LD, L = D.lessons, byId = Object.fromEntries(L.map(l => [l.id, l]));
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'islamic' + D.grade + '-lessons';
const store = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} return { get: (k, v) => d[k] ?? v, set: (k, v) => { d[k] = v; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} } }; })();
const embed = /embed=1/.test(location.search);
const img = s => (window.__CROP && window.__CROP[s]) || s;
const main = $('#main');
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 1700); }
function stars(n = 0) { const s = store.get('stars', 0) + n; store.set('stars', s); $('#stars').textContent = '⭐ ' + AR(s); if (n > 0) toast('⭐ +' + AR(n)); }
function goPage(p) { if (embed) parent.postMessage({ mb: 'go', p }, '*'); else toast('الصفحةُ ' + AR(p) + ' في الكتاب'); }
function closeAll() { if (embed) parent.postMessage({ mb: 'close' }, '*'); else go('#/'); }
const setHead = (t, s) => { $('#hT').firstChild.nodeValue = t; $('#hS').textContent = s || ''; };
const pgBtn = (p, t) => `<button class="pgb" data-go="${p}">📖 ${t || 'صفحة ' + AR(p)}</button>`;
const secIcon = { 'التوحيد': '🕋', 'الفقه والسلوك': '🌙', 'مقرر القرآن الكريم': '📗', 'الحديث والسيرة': '📜', 'الفقه': '🌙' };
const secCol = { 'التوحيد': '#0f8a6a', 'الفقه والسلوك': '#d9701a', 'مقرر القرآن الكريم': '#1d6fb8', 'الحديث والسيرة': '#7a3fb0', 'الفقه': '#d9701a' };

/* ───── الفهرس ───── */
function home() {
  setHead('الدراسات الإسلامية', D.title);
  let h = `<div class="big" style="margin-bottom:8px"><button class="hcard" style="background:#8a4ad8" data-r="#/tools"><span>🎡</span>أدواتُ الصف</button><button class="hcard" style="background:#1d6fb8" data-r="#/ask"><span>🤖</span>اسألْ مساعدَ الكتاب</button></div>`;
  let sec = '', unit = '', opn = false;
  for (const l of L) {
    if (l.sec !== sec) { sec = l.sec; unit = ''; if (opn) h += '</div>'; h += `<div class="sec">${secIcon[sec] || '📘'} ${esc(sec)}</div><div class="lgrid">`; opn = true; }
    if (l.unit && l.unit !== unit) { unit = l.unit; h += `</div><div class="unit">${esc(unit)}</div><div class="lgrid">`; }
    h += `<button class="lbtn ${l.kind === 'open' ? 'o' : ''}" data-r="#/u/${l.id}/0"><i>${l.kind === 'open' ? '🚪' : '📖'}</i><span>${esc(l.title)}<small>ص ${AR(l.frm)}${l.to > l.frm ? '–' + AR(l.to) : ''}</small></span></button>`;
  }
  main.innerHTML = h + '</div>';
}

/* ───── الدرس ───── */
const TABN = { 0: 'study', study: 'study', read: 'study', games: 'games', ask: 'ask' };
function lesson(id, tab) {
  const l = byId[id]; if (!l) return home();
  tab = TABN[tab] || 'study';
  setHead(l.title, l.sec + (l.unit ? ' — ' + l.unit : ''));
  const open = l.kind === 'open';
  main.innerHTML = `<div class="tabs"><button data-t="study" class="${tab === 'study' ? 'on' : ''}">📖 تعلّم</button>${open ? '' : `<button data-t="games" class="${tab === 'games' ? 'on' : ''}">🎮 ألعاب</button><button data-t="ask" class="${tab === 'ask' ? 'on' : ''}">🤖 اسأل</button>`}</div><div id="tb"></div>`;
  $$('.tabs button', main).forEach(b => b.onclick = () => { go(`#/u/${id}/${b.dataset.t}`); });
  const B = $('#tb');
  if (tab === 'study') study(B, l); else if (tab === 'games') games(B, l); else ask(B, l);
}
function study(B, l) {
  let h = `<div class="row">${pgBtn(l.frm, 'افتحْ الكتابَ في صفحة ' + AR(l.frm))}${l.to > l.frm ? `<span class="meta">من صفحة ${AR(l.frm)} إلى ${AR(l.to)}</span>` : ''}</div>`;
  h += l.pts.map((p, i) => `<div class="pt"><b>${AR(i + 1)}</b><div>${esc(p)}</div></div>`).join('');
  if (l.txt.length) h += `<div class="sec" style="font-size:20px">✨ من الكتاب (كما وردَ في صفحتِه)</div>` + l.txt.map((t, i) => `<div class="tx"><span class="tag">${esc(t.t)}</span> ${pgBtn(t.p)}<div class="cap">${esc(t.cap)}</div><img src="${img(t.img)}" alt="${esc(t.t)}: ${esc(t.cap)}" data-z="1">${t.text ? `<div class="row c"><button class="btn sm" data-r="#/u/${l.id}/games" data-memo="${i}">🧠 تدرّبْ على الحفظ</button></div>` : ''}</div>`).join('');
  if (l.kind !== 'open') h += `<div class="row c"><button class="btn" data-r="#/u/${l.id}/games">🎮 هيّا نلعب</button></div>`;
  B.innerHTML = h;
  $$('[data-memo]', B).forEach(b => b.addEventListener('click', () => { store.set('memoGo', b.dataset.memo); }));
}

/* ───── الألعاب ───── */
function games(B, l) {
  const list = [];
  if (l.mcq.length) list.push(['mcq', '🎯', 'اختَر الإجابةَ']);
  if (l.tf.length) list.push(['tf', '✅', 'صحٌّ أم خطأ']);
  if (l.match.length) list.push(['match', '🔗', 'وصِّل']);
  if (l.order) list.push(['order', '🔢', 'رتِّب']);
  if (l.txt.some(t => t.text)) list.push(['memo', '🧠', 'احفظ']);
  const go = store.get('memoGo', null);
  const menu = () => { B.innerHTML = `<div class="big">${list.map(([k, i, t], n) => `<button class="hcard" style="background:${['#0f8a6a', '#1d6fb8', '#d9701a', '#8a4ad8', '#c0392b'][n % 5]}" data-g="${k}"><span>${i}</span>${t}</button>`).join('')}</div><p class="meta" style="text-align:center">أجبْ بنفسِك، وإن أخطأتَ حاولْ مرةً أخرى</p>`; $$('[data-g]', B).forEach(b => b.onclick = () => run(b.dataset.g)); };
  const run = k => G[k](B, l, menu);
  if (go !== null && list.some(x => x[0] === 'memo')) { store.set('memoGo', null); G.memo(B, l, menu, +go); } else menu();
}
function finish(B, got, total, back, again) {
  const ok = got >= total * .7;
  B.innerHTML = `<div class="card done"><div class="big2">${ok ? '🌟' : '👍'}</div><div class="q">${ok ? 'أحسنتَ!' : 'محاولةٌ جميلة!'}<br>نتيجتُك ${AR(got)} من ${AR(total)}</div><div class="row c"><button class="btn" id="ag">↻ مرةً أخرى</button><button class="btn s" id="bk">القائمة</button></div></div>`;
  $('#ag').onclick = again; $('#bk').onclick = back; if (got) stars(got);
}
const G = {
  mcq(B, l, back) {
    const Q = shuf(l.mcq); let i = 0, got = 0;
    const next = () => {
      if (i >= Q.length) return finish(B, got, Q.length, back, () => G.mcq(B, l, back));
      const q = Q[i], opts = shuf(q.o.map((t, k) => ({ t, ok: k === q.a }))); let first = true;
      B.innerHTML = `<div class="card"><div class="prog"><i style="width:${i / Q.length * 100}%"></i></div><div class="q">${AR(i + 1)}) ${esc(q.q)}</div><div class="opts">${opts.map((o, k) => `<button data-k="${k}">${esc(o.t)}</button>`).join('')}</div><div class="msg"></div></div>`;
      $$('.opts button', B).forEach(b => b.onclick = () => {
        const o = opts[+b.dataset.k];
        if (o.ok) { b.classList.add('ok'); $('.msg', B).textContent = '✔ أحسنت!'; if (first) got++; $$('.opts button', B).forEach(x => x.disabled = true); setTimeout(() => { i++; next(); }, 900); }
        else { first = false; b.classList.add('no'); b.disabled = true; $('.msg', B).textContent = 'حاوِلْ مرةً أخرى'; }
      });
    }; next();
  },
  tf(B, l, back) {
    const Q = shuf(l.tf); let i = 0, got = 0;
    const next = () => {
      if (i >= Q.length) return finish(B, got, Q.length, back, () => G.tf(B, l, back));
      const q = Q[i]; let first = true;
      B.innerHTML = `<div class="card"><div class="prog"><i style="width:${i / Q.length * 100}%"></i></div><div class="q">${esc(q.s)}</div><div class="tfb"><button data-v="1">✔<br><small style="font-size:18px">صح</small></button><button data-v="0">✘<br><small style="font-size:18px">خطأ</small></button></div><div class="msg"></div></div>`;
      $$('.tfb button', B).forEach(b => b.onclick = () => {
        if ((b.dataset.v === '1') === q.v) { b.classList.add('ok'); $('.msg', B).textContent = '✔ أحسنت!'; if (first) got++; $$('.tfb button', B).forEach(x => x.disabled = true); setTimeout(() => { i++; next(); }, 900); }
        else { first = false; b.classList.add('no'); b.disabled = true; $('.msg', B).textContent = 'حاوِلْ مرةً أخرى'; }
      });
    }; next();
  },
  match(B, l, back) {
    const P = l.match, left = shuf(P.map((p, i) => i)); let sel = null, done = 0, miss = 0;
    B.innerHTML = `<div class="card"><div class="q">وصِّلْ كلَّ عبارةٍ بما يناسبُها</div><div class="mt"><div style="display:grid;gap:10px">${P.map((p, i) => `<button data-a="${i}">${esc(p[0])}</button>`).join('')}</div><div style="display:grid;gap:10px">${left.map(i => `<button data-b="${i}">${esc(P[i][1])}</button>`).join('')}</div></div><div class="msg"></div></div>`;
    const A = $$('[data-a]', B), Bb = $$('[data-b]', B);
    A.forEach(a => a.onclick = () => { if (a.classList.contains('ok')) return; A.forEach(x => x.classList.remove('sel')); a.classList.add('sel'); sel = a.dataset.a; });
    Bb.forEach(b => b.onclick = () => {
      if (b.classList.contains('ok')) return; if (sel === null) { $('.msg', B).textContent = 'اختَرْ من العمودِ الأولِ أولًا 👆'; return; }
      if (b.dataset.b === sel) { b.classList.add('ok'); const a = A[+sel]; a.classList.remove('sel'); a.classList.add('ok'); a.disabled = b.disabled = true; sel = null; done++; $('.msg', B).textContent = '✔ أحسنت!'; if (done === P.length) setTimeout(() => finish(B, Math.max(1, P.length - miss), P.length, back, () => G.match(B, l, back)), 700); }
      else { miss++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); $('.msg', B).textContent = 'ليس هذا، حاوِلْ مرةً أخرى'; }
    });
  },
  order(B, l, back) {
    const [title, steps] = l.order; const items = shuf(steps.map((s, i) => ({ s, i }))); let n = 0, miss = 0;
    B.innerHTML = `<div class="card"><div class="q">${esc(title)}</div><p class="meta">اضغطْ على العناصرِ بالترتيبِ الصحيح</p><div class="slots">${steps.map((s, i) => `<div class="slot" data-s="${i}"><b>${AR(i + 1)}</b><span></span></div>`).join('')}</div><div class="ord">${items.map(o => `<button data-i="${o.i}">${esc(o.s)}</button>`).join('')}</div><div class="msg"></div></div>`;
    $$('.ord button', B).forEach(b => b.onclick = () => {
      if (+b.dataset.i === n) { const s = $(`.slot[data-s="${n}"]`, B); s.classList.add('f'); $('span', s).textContent = b.textContent; b.style.visibility = 'hidden'; b.disabled = true; n++; $('.msg', B).textContent = '✔'; if (n === steps.length) setTimeout(() => finish(B, Math.max(1, steps.length - miss), steps.length, back, () => G.order(B, l, back)), 800); }
      else { miss++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); $('.msg', B).textContent = 'ليس الآن، فكّرْ في الترتيب'; }
    });
  },
  memo(B, l, back, pick) {
    const T = l.txt.map((t, i) => ({ t, i })).filter(x => x.t.text); let cur = pick != null && T.some(x => x.i === pick) ? pick : T[0].i, lvl = 1;
    const draw = () => {
      const it = l.txt[cur], W = it.text.split(/\s+/); const fr = [0, .3, .6, 1][lvl];
      const idx = shuf(W.map((w, i) => i)).slice(0, Math.max(1, Math.round(W.length * fr))); const hid = new Set(idx);
      B.innerHTML = `<div class="card"><div class="q">🧠 ${esc(it.t)}: ${esc(it.cap)}</div>${T.length > 1 ? `<div class="chips">${T.map(x => `<button data-c="${x.i}">${esc(x.t.t)} ${AR(T.indexOf(x) + 1)}</button>`).join('')}</div>` : ''}<p class="meta">المستوى ${AR(lvl)} من ٣ — اضغطْ على الكلمةِ المخفيّةِ لتظهرَ بعدَ أن تتذكّرَها</p><div class="mem">${W.map((w, i) => hid.has(i) ? `<button class="gap">${esc(w)}</button>` : esc(w)).join(' ')}</div><div class="row c"><button class="btn sm s" id="m0">↺ أعِدْ</button><button class="btn sm" id="m1">${lvl < 3 ? '⬆ أخفِ كلماتٍ أكثر' : '🌟 أحسنتَ'}</button><button class="btn sm s" id="mb">القائمة</button></div></div>`;
      $$('.gap', B).forEach(g => g.onclick = () => g.classList.toggle('sh'));
      $$('[data-c]', B).forEach(b => b.onclick = () => { cur = +b.dataset.c; lvl = 1; draw(); });
      $('#m0').onclick = draw; $('#mb').onclick = back; $('#m1').onclick = () => { if (lvl < 3) { lvl++; draw(); } else { stars(1); back(); } };
    }; draw();
  }
};

/* ───── المساعد (إجاباتٌ مضمّنةٌ من الكتاب فقط) ───── */
const norm = s => String(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set('ما هو هي من في علي عن الي ان هل كم اي ماذا لماذا متي كيف اذكر اذكري ما هذا هذه ذلك التي الذي او و ثم'.split(' '));
const toks = s => norm(s).split(' ').map(w => w.replace(/^(وال|بال|لل|ال)/, '')).filter(w => w.length > 1 && !STOP.has(w));
function kb(ls) {
  const K = [];
  for (const l of ls) {
    l.pts.forEach(p => K.push({ l, a: p, k: p }));
    l.mcq.forEach(q => K.push({ l, a: q.q.replace(/[:.]+$/, '') + ' ' + q.o[q.a], k: q.q + ' ' + q.o[q.a] }));
    l.tf.filter(x => x.v).forEach(x => K.push({ l, a: x.s, k: x.s }));
    l.match.forEach(m => K.push({ l, a: m[0] + ': ' + m[1], k: m[0] + ' ' + m[1] }));
  }
  return K;
}
function answer(K, q) {
  const qt = toks(q); if (!qt.length) return [];
  const sc = K.map(e => { const et = new Set(toks(e.k)); let s = 0; qt.forEach(w => { if (et.has(w)) s += 2; else if ([...et].some(x => x.length > 3 && w.length > 3 && (x.startsWith(w) || w.startsWith(x)))) s += 1; }); return { e, s }; }).filter(x => x.s >= Math.max(2, qt.length > 2 ? 3 : 2)).sort((a, b) => b.s - a.s);
  const seen = new Set(), out = [];
  for (const x of sc) { if (seen.has(x.e.a)) continue; seen.add(x.e.a); out.push(x.e); if (out.length >= 2) break; }
  return out;
}
function ask(B, l) {
  const ls = l ? [l] : L, K = kb(ls);
  const chips = (l ? l.mcq.map(q => q.q.replace(/[:.]+$/, '') + '؟') : []).slice(0, 6);
  B.innerHTML = `<div class="card"><div class="bub b">مرحبًا! أنا مساعدُ الكتابِ 🤖<br>أجيبُ من محتوى ${l ? 'هذا الدرس' : 'الكتاب'} فقط، دون ذكاءٍ اصطناعيّ.<small>اكتبْ سؤالَك أو اختَرْ سؤالًا</small></div>${chips.length ? `<div class="chips" id="ch">${chips.map(c => `<button>${esc(c)}</button>`).join('')}</div>` : ''}<div class="chat" id="chat"></div><div class="askin"><input id="qi" placeholder="اكتبْ سؤالَك هنا" aria-label="سؤالك"><button class="btn" id="qb">اسأل</button></div></div>`;
  const chat = $('#chat'), add = (h, c) => { const d = document.createElement('div'); d.className = 'bub ' + c; d.innerHTML = h; chat.appendChild(d); d.scrollIntoView({ block: 'nearest' }); };
  const go = q => {
    q = q.trim(); if (!q) return; add(esc(q), 'u'); const r = answer(K, q);
    if (!r.length) add(`لم أجدْ إجابةً لهذا السؤالِ في ${l ? 'هذا الدرس' : 'الكتاب'}. جرّبْ كلماتٍ أخرى أو راجعْ صفحاتِ الكتاب.${l ? '<br>' + pgBtn(l.frm, 'صفحة ' + AR(l.frm)) : ''}`, 'b');
    else add(r.map(e => `${esc(e.a)}<small>${esc(e.l.title)} — ${pgBtn(e.l.frm)}</small>`).join('<hr>'), 'b');
  };
  $('#qb').onclick = () => { go($('#qi').value); $('#qi').value = ''; };
  $('#qi').onkeydown = e => { if (e.key === 'Enter') $('#qb').click(); };
  $$('#ch button').forEach(b => b.onclick = () => go(b.textContent));
}

/* ───── أدوات الصف ───── */
const names = () => { const n = store.get('names', []); return n.length ? n : Array.from({ length: store.get('ncount', 25) }, (_, i) => 'الطالب ' + AR(i + 1)); };
let toolStop = () => {};
function tools() {
  setHead('أدواتُ الصف', 'العجلة · الاختيار العشوائي · المجموعات · المؤقّت');
  const T = [['wheel', '🎡 العجلة'], ['pick', '🎲 اختيار'], ['groups', '👥 مجموعات'], ['timer', '⏱️ مؤقّت'], ['names', '📝 الأسماء']];
  main.innerHTML = `<div class="ttabs">${T.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('')}</div><div class="card" id="tb"></div>`;
  const B = $('#tb'), show = k => { toolStop(); toolStop = () => {}; $$('.ttabs button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); store.set('ttab', k); toolStop = ({ wheel, pick, groups, timer, names: namesT })[k](B) || (() => {}); };
  $$('.ttabs button').forEach(b => b.onclick = () => show(b.dataset.k)); show(store.get('ttab', 'wheel'));
}
function winner(B, name) { const w = document.createElement('div'); w.className = 'winner'; w.innerHTML = `<div><small>🎉 الاختيارُ هو</small><b>${esc(name)}</b><button class="btn">حسنًا</button></div>`; document.body.appendChild(w); $('button', w).onclick = () => w.remove(); }
function wheel(B) {
  const list = names(); let used = [], ang = 0, spinning = false;
  B.innerHTML = `<div class="wwrap"><div class="wptr">▼</div><canvas width="640" height="640" aria-label="عجلة الأسماء"></canvas><button class="wspin">لُفّ!</button></div><div class="row c"><label><input type="checkbox" id="rm" checked> استبعادُ من وقعَ عليه الاختيار</label><button class="btn s sm" id="rs">↺ إعادةُ الجميع</button></div><p class="meta" style="text-align:center" id="left"></p>`;
  const cv = $('canvas', B), cx = cv.getContext('2d'), cols = ['#e8503a', '#f2a33a', '#d9b21f', '#3fa65a', '#3aa8d8', '#3a6ad8', '#8a4ad8', '#d84a9a'];
  const avail = () => list.filter(n => !used.includes(n));
  const draw = () => { const A = avail(), n = A.length || 1, R = 310; cx.clearRect(0, 0, 640, 640); cx.save(); cx.translate(320, 320); cx.rotate(ang);
    A.forEach((nm, i) => { const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, R, a0, a1); cx.fillStyle = cols[i % cols.length]; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(); cx.save(); cx.rotate((a0 + a1) / 2); cx.fillStyle = '#fff'; cx.font = `800 ${n > 30 ? 15 : n > 18 ? 19 : 25}px Tajawal,sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(nm.length > 16 ? nm.slice(0, 15) + '…' : nm, R - 16, 0); cx.restore(); });
    cx.restore(); $('#left', B).textContent = `المتبقّي: ${AR(A.length)} من ${AR(list.length)}`; };
  const spin = () => { const A = avail(); if (spinning || !A.length) return; spinning = true; const n = A.length, k = Math.random() * n | 0;
    const target = -Math.PI / 2 - (k + .5) / n * 2 * Math.PI, base = ang - (ang % (2 * Math.PI)), end = base + 2 * Math.PI * (5 + (Math.random() * 3 | 0)) + (((target - base) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), st = ang, t0 = performance.now(), Dm = 4200;
    const f = now => { const p = Math.min(1, (now - t0) / Dm), e = 1 - Math.pow(1 - p, 4); ang = st + (end - st) * e; draw(); if (p < 1) requestAnimationFrame(f); else { spinning = false; winner(B, A[k]); if ($('#rm', B).checked) used.push(A[k]); setTimeout(draw, 50); } };
    requestAnimationFrame(f); };
  $('.wspin', B).onclick = spin; cv.onclick = spin; $('#rs', B).onclick = () => { used = []; draw(); }; draw();
}
function pick(B) {
  const list = names(); let used = [];
  B.innerHTML = `<div class="pkcard" id="pk">؟</div><div class="row c"><span>عدد الطلاب:</span><select id="pn">${[1, 2, 3, 4, 5].map(i => `<option>${AR(i)}</option>`).join('')}</select><button class="btn" id="go">🎲 اخترْ</button><button class="btn s sm" id="rs">↺</button></div><div id="pr" class="meta"></div>`;
  $('#rs', B).onclick = () => { used = []; $('#pr', B).innerHTML = ''; };
  $('#go', B).onclick = () => { const k = $('#pn', B).selectedIndex + 1; let av = list.filter(n => !used.includes(n)); if (av.length < k) { used = []; av = list.slice(); } const ch = shuf(av).slice(0, k), c = $('#pk', B); let i = 0;
    const iv = setInterval(() => { c.textContent = list[Math.random() * list.length | 0]; if (++i > 18) { clearInterval(iv); c.textContent = ch.join('، '); used.push(...ch); $('#pr', B).innerHTML = 'اختيرَ سابقًا: ' + used.map(n => `<span class="pill">${esc(n)}</span>`).join(' '); } }, 80); };
}
function groups(B) {
  B.innerHTML = `<div class="row c"><span>عدد المجموعات:</span><select id="gn">${[2, 3, 4, 5, 6, 7, 8].map(i => `<option value="${i}" ${i === store.get('gc', 4) ? 'selected' : ''}>${AR(i)}</option>`).join('')}</select><button class="btn" id="go">👥 وزّعِ الطلاب</button></div><div class="grps"></div>`;
  const cols = ['#e8503a', '#3a7ae0', '#2f8f6a', '#8a4ad8', '#e0a21a', '#d84a9a', '#3aa8a8', '#6a6455'];
  $('#go', B).onclick = () => { const k = +$('#gn', B).value; store.set('gc', k); const G2 = Array.from({ length: k }, () => []); shuf(names()).forEach((n, i) => G2[i % k].push(n)); $('.grps', B).innerHTML = G2.map((g, i) => `<div class="grp" style="--c:${cols[i % 8]}"><b>المجموعة ${AR(i + 1)}</b>${g.map(n => `<span>${esc(n)}</span>`).join('')}</div>`).join(''); };
}
function timer(B) {
  let left = store.get('tsec', 120), total = left, run = false, iv;
  B.innerHTML = `<div class="tmd" id="td">0:00</div><div class="row c">${[30, 60, 120, 180, 300, 600].map(s => `<button class="btn s sm" data-s="${s}">${s < 60 ? AR(s) + ' ث' : AR(s / 60) + ' د'}</button>`).join('')}</div><div class="row c"><button class="btn" id="go">▶ ابدأ</button><button class="btn s" id="rs">↺</button></div>`;
  const d = $('#td', B), show = () => { d.textContent = AR(Math.floor(left / 60)) + ':' + AR(String(left % 60).padStart(2, '0')); d.classList.toggle('low', left <= 10 && left > 0); };
  const tog = () => { run = !run; $('#go', B).textContent = run ? '⏸ إيقاف' : '▶ ابدأ'; clearInterval(iv); if (run) iv = setInterval(() => { left--; show(); if (left <= 0) { clearInterval(iv); run = false; $('#go', B).textContent = '▶ ابدأ'; toast('⏰ انتهى الوقت'); } }, 1000); };
  $$('[data-s]', B).forEach(b => b.onclick = () => { left = total = +b.dataset.s; store.set('tsec', left); show(); });
  $('#go', B).onclick = () => { if (left <= 0) left = total; tog(); }; $('#rs', B).onclick = () => { clearInterval(iv); run = false; left = total; $('#go', B).textContent = '▶ ابدأ'; show(); };
  show(); return () => clearInterval(iv);
}
function namesT(B) {
  B.innerHTML = `<h3>📝 أسماءُ طلابِ الفصل</h3><p class="meta">اكتبْ كلَّ اسمٍ في سطر. تُحفَظُ الأسماءُ على هذا الجهازِ فقط.</p><textarea rows="8" aria-label="الأسماء">${esc(store.get('names', []).join('\n'))}</textarea><div class="row"><button class="btn" id="sv">💾 حفظ</button><button class="btn s sm" id="cl">مسحُ الأسماء</button></div><p class="meta">أو استعملِ الأرقامَ بدلَ الأسماء: عددُ الطلاب <input type="number" min="2" max="60" value="${store.get('ncount', 25)}" id="nc" style="width:80px"></p>`;
  $('#sv', B).onclick = () => { const A = $('textarea', B).value.split(/\n|،|,/).map(s => s.trim()).filter(Boolean); store.set('names', [...new Set(A)]); store.set('ncount', Math.max(2, Math.min(60, +$('#nc', B).value || 25))); toast(A.length ? '✓ حُفظ ' + AR(A.length) + ' اسمًا' : '✓ ستُستعمَلُ الأرقام'); };
  $('#cl', B).onclick = () => { $('textarea', B).value = ''; store.set('names', []); toast('مُسحتِ الأسماء'); };
}

/* ───── التوجيه ───── */
let H = location.hash; const stack = [];
const setHash = h => { if (location.protocol === 'blob:') return; try { location.hash = h; } catch (e) {} };
function go(h) { if (h === H) return route(); stack.push(H); H = h; setHash(h); route(); }
function route() {
  toolStop(); toolStop = () => {};
  const p = H.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  if (p[0] === 'u') lesson(p[1], p[2]);
  else if (p[0] === 'tools') tools();
  else if (p[0] === 'ask') { setHead('مساعدُ الكتاب', 'يجيبُ من محتوى الكتابِ فقط'); main.innerHTML = '<div id="ab"></div>'; ask($('#ab'), null); }
  else home();
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { goPage(+g.dataset.go); return; }
  const r = e.target.closest('[data-r]'); if (r) { go(r.dataset.r); return; }
  const z = e.target.closest('[data-z]'); if (z) { const Z = $('#zoomI'); $('img', Z).src = z.src; Z.classList.add('on'); }
});
$('#zoomI').onclick = () => $('#zoomI').classList.remove('on');
$('#hBack').onclick = () => { if (stack.length) { H = stack.pop(); setHash(H); route(); } else if (H && !/^#\/?$/.test(H)) { H = '#/'; setHash(H); route(); } else closeAll(); };
$('#hClose').onclick = closeAll;
if (!embed) $('#hClose').style.display = 'none';
addEventListener('hashchange', () => { if (location.hash !== H) { stack.push(H); H = location.hash; route(); } });
addEventListener('message', e => { const d = e.data || {}; if (d.mb === 'route' && typeof d.h === 'string') go(d.h); });
stars(0); route();
})();
