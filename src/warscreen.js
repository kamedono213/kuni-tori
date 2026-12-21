// ---------- バトルの 画面「街とり」。戦場は せめる 国の 形。指で なぞって 兵を 送る
// opt = { me, foe, setup: makeWar の opt, cards: ['tank',…](4まい まで), army, en, myCol, terrain, done(result) }
// 線で きった 区画(ボロノイ)。かえす: 点の ならびと、それぞれの 辺の となり(-1 は 外)
function cellOf(P, i, box) {
  let poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]], nb = [-1, -1, -1, -1];
  for (let j = 0; j < P.length; j++) {
    if (j === i) continue;
    const a = P[i], b = P[j], nx = b[0] - a[0], ny = b[1] - a[1], c = (b[0] * b[0] + b[1] * b[1] - a[0] * a[0] - a[1] * a[1]) / 2;
    const out = [], on = [], f = p => p[0] * nx + p[1] * ny - c;
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length], fp = f(p), fq = f(q);
      const X = () => { const t = fp / (fp - fq); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      if (fp <= 0) { out.push(p); on.push(nb[k]); if (fq > 0) { out.push(X()); on.push(j); } }
      else if (fq <= 0) { out.push(X()); on.push(nb[k]); }
    }
    poly = out; nb = on;
  }
  return { poly, nb };
}
const growBB = (b, x, y) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); };
function battleScreen(opt) {
  const W = makeWar(opt.setup), D = CITY[opt.setup.c], N = W.N, col = COLORS[opt.myCol] || COLORS.red, defend = !!opt.setup.defend;
  const wx = WX[opt.setup.wx], cards = opt.cards.slice(0, 4), FOE = '#3f3a44';
  show(`<div class="wtop"><button class="btn sm" id="quit" data-noconfirm>にげる</button>${flagImg(opt.me, 'bfl')}<div class="wbar"><i id="wbL" style="background:${col.main}"></i><b id="wbn"></b></div>${flagImg(opt.foe, 'bfl')}<b class="wtm">⏱️<span id="wtm">${WAR.TMAX}</span></b></div>
    <div class="whint" id="whint"></div>
    <div class="wstage" id="stage"><canvas class="wcv"></canvas>${wx ? `<div class="wsky">${wx.icon} ${wx.name}</div>` : ''}<div class="wbig" id="wbig" hidden></div></div>
    <div class="wfoot">${cards.map((t, i) => `<button class="wcard" data-i="${i}" data-noconfirm><img src="${unitPic(t, opt.myCol)}" alt=""><b>${UNITS[t].name}</b><small>${CARD[t].say}</small><i class="wcd" hidden></i></button>`).join('') || '<p class="wnone">🎴 札は まだ ない。ぐんびで 戦車を 買うと つかえるよ</p>'}</div>`, 'is-war');
  const box = $('#stage'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  let vw = 0, vh = 0, dpr = 1, P = [], R = 22, land = null, cells = [], LA = null, LB = null, wave = null, paused = false, shake = 0, over = 0, sent = false, armed = -1, everSent = false, hintKey = '', whole = null, compact = false;
  const fx = [], used = [], own = N.map(n => n.own);
  const layer = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c; };
  // 大きさに 合わせて 地図を おく。国が 横長・縦長の 時は 1.4倍まで のばして、画面を ひろく 使う
  const fit = () => {
    const r = box.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return; compact = r.height < 330;
    vw = r.width; vh = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    const px = 25, pt = 44, pb = compact ? 30 : 40, aw = vw - px * 2, ah = vh - pt - pb, s = Math.min(aw / D[0], ah / D[1]);
    const sx = Math.min(aw / D[0], s * 1.4), sy = Math.min(ah / D[1], s * 1.4), ox = (vw - D[0] * sx) / 2, oy = pt + (ah - D[1] * sy) / 2;
    P = N.map(n => [ox + n.x * sx, oy + n.y * sy]);
    let md = 1e9; P.forEach((a, i) => P.forEach((b, j) => { if (i < j) md = Math.min(md, Math.hypot(a[0] - b[0], a[1] - b[1])); }));
    R = clamp(md * 0.37, 15, 25);
    land = new Path2D(); land.addPath(new Path2D(D[2]), new DOMMatrix([sx, 0, 0, sy, ox, oy]));
    // 陸が ほとんど ない 街には 島を 足す
    N.forEach((n, i) => {
      if (!n.b) return; const p = new Path2D(), q = P[i], rr = Math.max(R * 1.9, 36);
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, w = rr * (1 + 0.13 * Math.sin(a * 3 + i) + 0.07 * Math.sin(a * 5 + i * 2)); p[k ? 'lineTo' : 'moveTo'](q[0] + Math.cos(a) * w * 1.1, q[1] + Math.sin(a) * w * 0.9); }
      p.closePath(); land.addPath(p);
    });
    cells = P.map((_, i) => { const c = cellOf(P, i, [-5, -5, vw + 5, vh + 5]), p = new Path2D(); c.poly.forEach((q, k) => p[k ? 'lineTo' : 'moveTo'](q[0], q[1])); p.closePath(); c.path = p; return c; });
    // 区画の 中の 陸の 囲み(国旗を 1枚 ちょうど 入れる)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    cells.forEach((c, i) => {
      const o = [1e9, 1e9, -1e9, -1e9], b = o.slice(); c.poly.forEach(q => growBB(o, q[0], q[1]));
      for (let a = 0; a <= 30; a++) for (let e = 0; e <= 30; e++) { const x = o[0] + (o[2] - o[0]) * a / 30, y = o[1] + (o[3] - o[1]) * e / 30; if (ctx.isPointInPath(c.path, x, y) && ctx.isPointInPath(land, x, y)) growBB(b, x, y); }
      c.bb = b[0] > b[2] ? [P[i][0] - 30, P[i][1] - 20, P[i][0] + 30, P[i][1] + 20] : b;
    });
    LA = layer(); LB = layer(); paint(LB); wave = null;
  };
  const LAND = { cold: '#e9f1f6', desert: '#efdca6', mount: '#d3dbac' }[opt.terrain] || '#e3e8bd';
  function paint(L) { // 陸と 区画を 今の 持ち主の 国旗で ぬる(whole: 首都が おちたら ぜんぶ 1枚の 国旗)
    const x = L.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh);
    x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 12; x.stroke(land); x.fillStyle = LAND; x.fill(land);
    if (whole) {
      const b = [1e9, 1e9, -1e9, -1e9]; cells.forEach(c => { growBB(b, c.bb[0], c.bb[1]); growBB(b, c.bb[2], c.bb[3]); });
      const f = bigFlag(whole); if (f) flagFill(x, f, b, land);
    } else {
      cells.forEach((c, i) => {
        if (!own[i]) return; const f = bigFlag(own[i] === 1 ? opt.me : opt.foe);
        x.save(); x.clip(c.path);
        if (f) flagFill(x, f, c.bb, land); else { x.fillStyle = own[i] === 1 ? col.light : '#b9b3a4'; x.fill(land); }
        if (own[i] === 2) { x.fillStyle = 'rgba(25,20,30,.34)'; x.fill(land); }
        x.restore();
      });
      x.save(); x.clip(land);
      cells.forEach((c, i) => c.poly.forEach((q, k) => {
        const j = c.nb[k]; if (j < i) return; const e = c.poly[(k + 1) % c.poly.length], A = own[i], Z = own[j];
        x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(e[0], e[1]);
        if (A === Z) { x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke(); }
        else { x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = 3.5; x.strokeStyle = A === 1 || Z === 1 ? col.main : FOE; x.stroke(); }
      }));
      x.restore();
    }
    x.lineWidth = 1.5; x.strokeStyle = 'rgba(40,50,40,.8)'; x.stroke(land);
  }
  const keepOld = () => { const x = LA.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, LA.width, LA.height); x.drawImage(LB, 0, 0); };
  const puff = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 30 + Math.random() * 70; fx.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, T: 0.45, c }); } };
  const word = (x, y, s, c) => fx.push({ k: 'w', x, y, s, c, t: 0, T: 0.9 });
  let hitN = 0;
  function events() {
    for (const e of W.ev) {
      const q = e.i != null ? P[e.i] : null;
      if (e.k === 'hit') { if (hitN++ % 5 === 0) { puff(q[0] + (Math.random() - 0.5) * R, q[1] + (Math.random() - 0.5) * R, 2, '#ffd54a'); BSE.shot('inf'); } }
      else if (e.k === 'clash') { const a = P[e.a], b = P[e.b], x = a[0] + (b[0] - a[0]) * e.p, y = a[1] + (b[1] - a[1]) * e.p; puff(x, y, 10, '#ffb03a'); word(x, y - 12, '💥-' + e.n, '#fff'); BSE.boom(false); }
      else if (e.k === 'take') {
        keepOld(); own[e.i] = e.own; paint(LB); wave = { i: e.i, t: 0, T: 0.5 };
        fx.push({ k: 'r', x: q[0], y: q[1], t: 0, T: 0.6, c: e.own === 1 ? col.main : FOE });
        if (e.own === 1) { puff(q[0], q[1], 14, '#ffe27a'); word(q[0], q[1] - R - 16, 'とった!', '#ffe27a'); shake = 0.25; SE.play('star'); }
        else if (e.prev === 1) { word(q[0], q[1] - R - 16, 'とられた', '#cfd8ff'); shake = 0.25; SE.play('ng'); }
        if (N[e.i].sp && e.own === 1) { const s = SPOT[N[e.i].sp]; say(`${s.icon} ${s.name}を とった! ${s.say}`); }
      } else if (e.k === 'cap2') { fx.push({ k: 'r', x: q[0], y: q[1], t: 0, T: 1, c: '#ffd23e' }); word(q[0], q[1] - R - 16, '＋' + e.n, '#ffe27a'); shake = 0.5; SE.play('perfect'); say('🏰 のこりの 兵が あつまった! 2つ目の 首都も とろう'); big2('首都を とった!<small>てきの 首都が うつった。もう ひとつ!</small>'); }
      else if (e.k === 'warn') { SE.play('ng'); word(q[0], q[1] - R - 26, '⚠️', '#fff'); say(e.c === 'art' ? '⚠️ 大砲が ねらっている! 兵を 外へ 送って よけよう' : '⚠️ ヘリが 来る! その 街に 兵を あつめよう'); }
      else if (e.k === 'dep') { const nm = UNITS[e.u].name; fx.push({ k: 'r', x: q[0], y: q[1], t: 0, T: 0.7, c: e.own === 1 ? '#39e07a' : FOE }); word(q[0], q[1] - R - 16, nm + (e.own === 1 ? ' 出撃!' : 'が 出た'), e.own === 1 ? '#c8ffd8' : '#ffd0d0'); if (e.own === 1) { SE.play('ok'); say(`${nm}が 街に のこった。${UNIT[e.u].go ? 'なぞると いっしょに 進む' : e.u === 'art' ? 'となりの てきを うちつづける' : 'この 街の 兵が はやく ふえる'}`); } else { SE.play('ng'); say(`⚠️ てきの ${nm}が 出た! ${e.u === 'tank' ? '大砲が つよい' : e.u === 'art' ? '騎兵で たおそう' : '気をつけて'}`); } }
      else if (e.k === 'kill') { const x = q ? q[0] : P[e.a][0] + (P[e.b][0] - P[e.a][0]) * e.p, y = q ? q[1] : P[e.a][1] + (P[e.b][1] - P[e.a][1]) * e.p; { puff(x, y, 12, '#555'); word(x, y - 14, UNITS[e.u].name + (e.own === 1 ? 'が やられた' : 'を たおした!'), e.own === 1 ? '#cfd8ff' : '#ffe27a'); BSE.boom(false); if (e.own === 2) SE.play('star'); } }
      else if (e.k === 'shell') { const b = P[e.to]; fx.push({ k: 'b', x: q[0], y: q[1] - R * 0.5, x2: b[0], y2: b[1], t: 0, T: 0.5, c: e.own === 1 ? col.main : FOE, big: true, hit: () => { puff(b[0], b[1], 8, '#ff8a3a'); if (e.n > 0) word(b[0], b[1] - R - 12, (e.tk ? '戦車に ' : '') + '-' + e.n, '#fff'); BSE.boom(false); } }); }
      else if (e.k === 'two') { if (e.own === 2) { say('⚠️ てきが 2か所から 同時に せめてきた!'); SE.play('ng'); [e.a, e.b].forEach(i => fx.push({ k: 'r', x: P[i][0], y: P[i][1], t: 0, T: 0.9, c: '#ff3b2f' })); } }
      else if (e.k === 'gun') { const b = P[e.to]; fx.push({ k: 'b', x: q[0], y: q[1] - R * 0.6, x2: b[0], y2: b[1], t: 0, T: 0.45, c: e.own === 1 ? col.main : FOE }); }
      else if (e.k === 'medic') { word(q[0], q[1] - R - 14, '＋' + e.n, '#9dffb0'); fx.push({ k: 'r', x: q[0], y: q[1], t: 0, T: 0.6, c: '#39c46a' }); SE.play('ok'); }
      else if (e.k === 'fort') { word(q[0], q[1] - R - 14, '🛡️ とりで!', '#fff'); fx.push({ k: 'r', x: q[0], y: q[1], t: 0, T: 0.6, c: SPOT.fort.col }); SE.play('star'); }
      else if (e.k === 'sup') { N.forEach((n, i) => { if (n.own === e.own) fx.push({ k: 'r', x: P[i][0], y: P[i][1], t: 0, T: 0.8, c: '#39c46a' }); }); say('補給車: 自分の 街の 兵が はやく ふえる!'); SE.play('star'); }
      else if (e.k === 'mis') { SE.play('ng'); word(q[0], q[1] - R - 16, '🚀 くるぞ', '#fff'); }
      else if (e.k === 'art') { puff(q[0], q[1], 22, '#ff8a3a'); word(q[0], q[1] - R - 14, '💥-' + e.n, '#fff'); shake = 0.35; BSE.boom(true); }
      else if (e.k === 'go' && e.own === 1) { SE.play('select'); everSent = true; }
      else if (e.k === 'end') finish(e);
    }
    W.ev.length = 0;
  }
  const big2 = h => { const el = $('#wbig'); el.hidden = false; el.className = 'wbig win up'; el.innerHTML = h; setTimeout(() => { if (!W.over && el.isConnected) el.hidden = true; }, 1700); };
  const BW = opt.setup.boss && !defend;
  function finish(e) {
    over = 0.001; armed = -1; drag = null; sel = -1; cardsUI();
    if (e.why !== 'time') { keepOld(); whole = e.win ? opt.me : opt.foe; paint(LB); wave = { i: W.capI(), t: 0, T: 1.1 }; shake = 0.9; BSE.boom(true); ['#ffe27a', '#ff8a3a', '#fff', col.main].forEach(c => puff(P[W.capI()][0], P[W.capI()][1], 16, c)); }
    const el = $('#wbig'), n = `<small>街の 数 ${W.count(1)} 対 ${W.count(2)}</small>`; el.hidden = false; el.className = 'wbig ' + (e.win ? 'win' : 'lose');
    el.innerHTML = e.win && BW ? `🎆 ${opt.setup.boss === 2 ? '超大国' : '大国'} ${esc(BY[opt.setup.c].n)}に 勝った!<small>${e.why === 'cap' ? '2つの 首都を ぜんぶ とった!' : e.why === 'all' ? 'てきを おいだした!' : '時間ぎれ… 街の 数で 勝ち!'}</small>` : e.win ? (e.why === 'cap' ? `🏰 首都を とった!<small>${esc(BY[opt.setup.c].n)}が 自分の 国旗に</small>` : e.why === 'all' ? 'てきを おいだした!' : defend ? 'まもりきった!' : '時間ぎれ… 勝ち!' + n)
      : e.why === 'time' ? '時間ぎれ… まけ' + n : defend ? '首都を とられた…' : '自分の 街が なくなった…';
    SE.play(e.win ? 'clear' : 'over');
  }
  // ---- 指: 自分の 街から なぞって、ゆびを はなした 街へ 送る。とちゅうで 通った 自分の 街も いっしょに 出る。タップ→タップでも 送れる
  let drag = null, sel = -1;
  const at = (x, y, pad) => { let b = -1, bd = R + pad; P.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = i; } }); return b; };
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const kind = () => armed >= 0 ? cards[armed] : '', tg = () => armed >= 0 ? CARD[cards[armed]].tg : '';
  const spend = () => { used.push(armed); armed = -1; cardsUI(); };
  const order = (src, dst) => {
    const s = src.filter(i => i !== dst && N[i].own === 1);
    if (W.send(s, dst, 1)) return;
    SE.play('ng'); say(s.some(i => N[i].t < 2 && !N[i].u.length) ? '兵が 足りない。すこし まとう' : 'そこへは まだ 行けない。となりの 街から じゅんばんに');
  };
  cv.addEventListener('pointerdown', e => {
    if (W.over || paused || drag) return; const [x, y] = pos(e), i = at(x, y, 16);
    if (tg() === 'foe' || tg() === 'own') {
      if (i < 0) return; if (W.card(kind(), 1, i)) { spend(); return; }
      SE.play('ng'); say(tg() === 'foe' ? 'てきの 街か 白い 街を えらんでね' : N[i].own === 1 ? 'そこは もう とりでに なっている' : `${UNITS[kind()].name}は 自分の 色の 街に 出してね`); return;
    }
    if (i < 0) { sel = -1; return; }
    if (sel >= 0 && sel !== i && N[sel].own === 1) { order([sel], i); sel = -1; return; }
    if (N[i].own !== 1) { SE.play('ng'); say('自分の 色の 街から なぞってね'); return; }
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* なくても 動く */ }
    drag = { id: e.pointerId, src: [i], x, y, over: i, moved: false };
  });
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const [x, y] = pos(e);
    if (Math.hypot(x - P[drag.src[0]][0], y - P[drag.src[0]][1]) > R + 6) drag.moved = true;
    const st = Math.ceil(Math.hypot(x - drag.x, y - drag.y) / 8) || 1; // はやく なぞっても とちゅうの 街を ひろう
    for (let k = 1; k <= st; k++) { const i = at(drag.x + (x - drag.x) * k / st, drag.y + (y - drag.y) * k / st, 4); if (i >= 0 && N[i].own === 1 && !drag.src.includes(i)) drag.src.push(i); }
    drag.x = x; drag.y = y; drag.over = at(x, y, 18);
  });
  const up = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (cancel || W.over) return;
    if (!d.moved) { sel = d.src[0]; return; }
    const to = at(d.x, d.y, 18); sel = -1;
    if (to >= 0 && !(d.src.length === 1 && d.src[0] === to)) order(d.src, to);
  };
  cv.addEventListener('pointerup', e => up(e, false)); cv.addEventListener('pointercancel', e => up(e, true));
  // ---- 札
  const cbs = [...app().querySelectorAll('.wcard')];
  function cardsUI() { cbs.forEach((b, i) => { b.classList.toggle('on', armed === i); b.disabled = used.includes(i); }); cdKey = -1; }
  let cdKey = -1; // つぎの 札を つかえるまでの びょう
  function cdUI() { const s = W.over ? 0 : Math.max(0, Math.ceil(W.cd[1])); if (s === cdKey) return; if (!s && cdKey > 0 && used.length < cards.length) SE.play('select'); cdKey = s; cbs.forEach((b, i) => { const e = b.querySelector('.wcd'); const ng = !W.can(cards[i]); e.hidden = !(s || ng) || used.includes(i); e.textContent = ng ? wx.icon + '✕' : s; }); }
  cbs.forEach((b, i) => { b.onclick = () => { if (W.over || used.includes(i)) return; if (!W.can(cards[i])) { SE.play('ng'); say(`${wx.name}で ${UNITS[cards[i]].name}は つかえない`); return; } if (W.cd[1] > 0) { SE.play('ng'); say(`札は あと ${Math.ceil(W.cd[1])}びょうで つかえる`); return; } armed = armed === i ? -1 : i; sel = -1; sayT = 0; SE.play('ok'); cardsUI(); }; });
  $('#quit').onclick = async () => {
    if (W.over || paused) return; paused = true;
    const y = await ask('<b>にげる?</b><p class="kn">兵は みんな もどってくるよ</p>', 'にげる', 'たたかう'); paused = false;
    if (y) { cleanup(); cleanup = null; opt.done(null); }
  };
  let sayT = 0; const say = t => { $('#whint').textContent = hintKey = t; sayT = 2; };
  function hint() {
    if (sayT > 0) return;
    const spt = N.filter(n => n.sp && n.own !== 1), sn = spt.length && SPOT[spt[Math.floor(W.T / 4) % spt.length].sp];
    const t = wx && W.T < 4 ? `${wx.icon} ${wx.name}: ${wx.say}` : armed >= 0 ? CARD[cards[armed]].how : !W.over && W.T > 4 && used.length === 0 && cards.some(c => UNIT[c]) && W.cd[1] <= 0 && W.T < 20 ? '🎴 札を えらんで 自分の 街に 出そう' : sel >= 0 ? 'つぎに 行き先の 街を タップ' : !everSent ? '👆 光る 街から となりの 街へ ゆびで なぞろう'
      : W.T > WAR.RUSH ? '🔥 ラストスパート! せめる 力が どんどん 上がる' : defend ? '🏰 首都を まもって、てきの 🚩きちを とろう' : W.T < 14 ? '数字より 多い 兵が 着くと 街が とれる' : W.T < 26 && sn ? `${sn.icon} ${sn.name}を とると、${sn.say}` : '🏰 てきの 首都を とれば 勝ち!';
    if (t !== hintKey) $('#whint').textContent = hintKey = t;
  }
  SE.play('start');
  const ro = new ResizeObserver(fit); ro.observe(box); fit();
  loadFlags([opt.me, opt.foe]).then(() => { if (LB) paint(LB); });
  const stop = loop((dt, T) => {
    if (!paused && !W.over && !document.hidden) { W.enemy(dt); W.step(dt); }
    if (P.length) events(); sayT -= dt; hint(); cdUI(); if (shake > 0) shake -= dt; if (P.length) draw(T, dt);
    const a = W.sum(1), b = W.sum(2); $('#wbL').style.width = a / Math.max(1, a + b) * 100 + '%'; $('#wbn').textContent = `${Math.round(a)} ⚔️ ${W.fx.hide ? '?' : Math.round(b)}`; $('#wtm').textContent = Math.max(0, Math.ceil(WAR.TMAX - W.T));
    if (!over || sent) return; over += dt;
    if (BW && W.win && over < 4 && Math.floor(over * 3.2) !== Math.floor((over - dt) * 3.2)) { const x = vw * (0.12 + Math.random() * 0.76), y = vh * (0.08 + Math.random() * 0.8), c = ['#ffe27a', '#ff6a5a', '#7ad8ff', '#9dffb0', '#ffb3f0'][Math.floor(Math.random() * 5)]; puff(x, y, 26, c); puff(x, y, 12, '#fff'); fx.push({ k: 'r', x, y, t: 0, T: 0.7, c }); BSE.boom(false); } // 大国に 勝った 花火
    if (over < (BW && W.win ? 4.6 : 2.6)) return; sent = true;
    // たおれた 兵の わりあいだけ 軍も へる(自分は 歩兵だけ・少し)。勝ったら てきの ほりょが ふえる
    const lr = W.lost[1] / (W.lost[1] + a + 1), kr = W.lost[2] / (W.lost[2] + b + 1), dL = {}, dR = {};
    for (const t of ['inf', 'elite']) dL[t] = Math.round((opt.army[t] || 0) * 0.3 * lr);
    for (const t of UT) dR[t] = Math.round((opt.en.army[t] || 0) * (W.win ? 0.85 : 0.7 * kr));
    opt.done({ win: W.win, why: W.why, sp: used.length > 0, deadL: dL, deadR: dR });
  });
  cleanup = () => { stop(); ro.disconnect(); };
  window.WARDBG = { W, P: () => P, cards }; // テスト(tools/wartest.js)が 街の 場所を 知るため
  const FN = '"M PLUS Rounded 1c",system-ui,sans-serif';
  const txt = (s, x, y, size, fill, line = '#fff', lw = 3) => { ctx.font = `900 ${size}px ${FN}`; ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); };
  const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  function draw(T, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#4ea6dd'; ctx.fillRect(0, 0, vw, vh);
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 16, (Math.random() - 0.5) * shake * 16);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.ellipse((i * 97 + T * 8) % (vw + 60) - 30, (i * 61) % vh, 16, 2, 0, 0, 7); ctx.fill(); }
    if (wave) { // 色が 街から 広がる
      wave.t += dt; const q = P[wave.i], p = wave.t / wave.T;
      ctx.drawImage(LA, 0, 0, vw, vh); ctx.save(); ctx.beginPath(); ctx.arc(q[0], q[1], p * Math.hypot(vw, vh) * (wave.T > 1 ? 1 : 0.6), 0, 7); ctx.clip(); ctx.drawImage(LB, 0, 0, vw, vh); ctx.restore();
      if (p > 1) wave = null;
    } else ctx.drawImage(LB, 0, 0, vw, vh);
    roads(); if (wx) sky(T); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tgt = drag && drag.moved ? drag.over : -1;
    if (drag && drag.moved) { const q = tgt >= 0 ? P[tgt] : [drag.x, drag.y]; for (const i of drag.src) if (i !== tgt) { ctx.lineWidth = 9; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = col.main; ctx.stroke(); } }
    N.forEach((n, i) => label(n, P[i])); for (const g of W.G) if (!g.k) march(g, T); for (const g of W.G) if (g.k) march(g, T); N.forEach((n, i) => city(n, i, T, tgt)); N.forEach((n, i) => { unitsOf(n, i); n.sg.forEach((s, k) => fightAt(s, i, k, T)); }); for (const g of W.G) tagOf(g); for (const m of W.M) missile(m, T);
    if (!everSent && !drag && W.T > 0.6) demo(T);
    effects(dt);
  }
  function roads() {
    ctx.lineCap = 'round';
    for (const e of W.E) { const a = P[e.a], b = P[e.b]; ctx.setLineDash(e.sea ? [2, 9] : []); ctx.lineWidth = e.sea ? 6 : 8; ctx.strokeStyle = 'rgba(40,50,70,.45)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.stroke(); }
    ctx.setLineDash([]);
  }
  const radius = n => R * (n.s === 3 ? 1.12 : n.s === 2 ? 1 : 0.9);
  const flies = n => !W.fx.fly && (n.sp === 'air' || n.u.some(u => u.k === 'heli'));
  const hpBar = (x, y, w, p, c) => { ctx.fillStyle = 'rgba(20,25,35,.75)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = p > 0.5 ? c : p > 0.25 ? '#ffb020' : '#ff4530'; ctx.fillRect(x - w / 2, y, Math.max(1, w * p), 3); };
  function fightAt(s, i, k, T) { // 街を せめている さいちゅうの 兵(来た ほうの そばに 立つ)
    if (s.n <= 0.01) return; const q = P[i], z = P[s.from == null ? i : s.from], L = Math.hypot(z[0] - q[0], z[1] - q[1]) || 1, d = R + 15, sd = (s.k ? 13 : -9) + k * 3, ux = (z[0] - q[0]) / L, uy = (z[1] - q[1]) / L, x = q[0] + ux * d - uy * sd, y = q[1] + uy * d + ux * sd - Math.abs(Math.sin(T * 14 + k)) * 3;
    drawSpr(ctx, s.k || 'inf', s.own === 1 ? colKey(col) : 'enemy', x, y + 10, s.k ? 0.75 : 0.5, ux > 0 ? -1 : 1); if (s.k) hpBar(x, y + 13, 26, s.n / (s.mx || s.n), '#39d06a');
  }
  function unitsOf(n, i) { // 街に いる 兵器(左右に 小さな 絵と 体力)
    if (!n.u.length || W.fx.hide && n.own !== 1 && !W.over && !n.nb.some(k => N[k].own === 1)) return;
    const q = P[i], r = radius(n), s = Math.max(14, R * 0.8), key = n.own === 1 ? colKey(col) : 'enemy', c = n.own === 1 ? col.main : FOE, L = n.u.slice(0, 4);
    L.forEach((u, k) => { const side = k % 2 ? 1 : -1, x = clamp(q[0] + side * (r + s * 0.72), s + 2, vw - s - 2), y = q[1] + r * 0.4 - Math.floor(k / 2) * (s * 2.05); dot(x, y + 1.5, s + 1.5, 'rgba(0,0,0,.3)'); dot(x, y, s + 1.5, c); dot(x, y, s, '#fff'); const im = SPR[u.k] && SPR[u.k][key], H = SPR_SRC[u.k] && SPR_SRC[u.k].h; if (im) drawSpr(ctx, u.k, key, x, y, Math.min(s * 1.65 / H, s * 1.9 * im.height / (im.width * H)), 1, 0, 1, true); hpBar(x, y + s + 1, s * 1.6, u.hp / u.mx, '#39d06a'); });
    if (n.u.length > 4) txt('+' + (n.u.length - 4), q[0] + r + s, q[1] - r * 0.6, 11, '#fff', '#222');
  }
  function city(n, i, T, tgt) {
    const q = P[i], big = n.cap || n.base, r = radius(n), pulse = 0.5 + 0.5 * Math.sin(T * 5), jx = n.hit > 0 && !W.over ? (Math.random() - 0.5) * 5 : 0;
    const pick = drag && drag.src.includes(i) || sel === i, aim = tgt === i && !(drag.src.length === 1 && drag.src[0] === i), artT = tg() === 'foe' && n.own !== 1, ownT = tg() === 'own' && n.own === 1 && !(kind() === 'eng' && n.fort), flyT = n.own !== 1 && (drag && flies(N[drag.src[0]]) || sel >= 0 && flies(N[sel])), first = !everSent && n.own === 1;
    if (flyT && !aim) { ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.6})`; ctx.beginPath(); ctx.arc(q[0], q[1], r + 6 + pulse * 3, 0, 7); ctx.stroke(); }
    if (ownT) dot(q[0], q[1], r + 8 + pulse * 4, `rgba(70,220,120,${0.45 + pulse * 0.45})`);
    if (aim || artT) dot(q[0], q[1], r + 8 + pulse * 4, `rgba(255,80,50,${0.35 + pulse * 0.35})`); else if (pick || first) dot(q[0], q[1], r + 8 + pulse * 4, `rgba(255,226,90,${0.45 + pulse * 0.45})`);
    const x = q[0] + jx, sp = n.sp ? SPOT[n.sp] : n.fort ? SPOT.fort : null;
    if (n.own && (n.u.some(u => u.k === 'supply') || n.nb.some(k => N[k].own === n.own && N[k].u.some(u => u.k === 'supply')))) { ctx.lineWidth = 3; ctx.strokeStyle = '#39e07a'; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -T * 20; ctx.beginPath(); ctx.arc(x, q[1], r + 8, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    dot(x, q[1] + 3, r + 2, 'rgba(0,0,0,.28)'); dot(x, q[1], r + (big ? 3.5 : sp ? 5 : 2), big ? '#ffd23e' : sp ? sp.col : '#fff'); dot(x, q[1], r, n.own === 1 ? col.main : n.own === 2 ? FOE : '#fffdf2');
    if (n.hit > 0) dot(x, q[1], r, `rgba(255,255,255,${n.hit * 0.5})`);
    ctx.font = `900 ${r * 1.12}px ${FN}`; ctx.fillStyle = n.own ? '#fff' : '#3c3a33'; ctx.fillText(W.fx.hide && n.own !== 1 && !W.over && !n.nb.some(k => N[k].own === 1) ? '?' : String(Math.max(0, Math.round(n.t))), x, q[1] + r * 0.06);
    if (big) { ctx.font = `${Math.max(16, r * 0.95)}px sans-serif`; ctx.fillText(n.cap ? '🏰' : '🚩', q[0] + r * 0.95, q[1] - r * 0.8); }
    const ic = []; if (n.sp) ic.push(SPOT[n.sp]); if (n.fort && n.sp !== 'fort') ic.push(SPOT.fort);
    ic.forEach((s, k) => { const bx = q[0] - r * 0.95 + k * r * 1.9 * (big ? 0 : 1), by = q[1] - r * 0.85 + (big ? k : 0), br = Math.max(11, r * 0.62); dot(bx, by + 1.5, br + 2, 'rgba(0,0,0,.3)'); dot(bx, by, br + 2, s.col); dot(bx, by, br, '#fff'); ctx.font = `${br * 1.25}px sans-serif`; ctx.fillText(s.icon, bx, by + 1); });
  }
  function label(n, q) { // 街の 名前(漢字には よみがなを 上に)
    if (compact) { const s = (n.rd || n.n).split('・')[0]; ctx.font = `900 10px ${FN}`; const w = ctx.measureText(s).width; txt(s, clamp(q[0], w / 2 + 2, vw - w / 2 - 2), q[1] + radius(n) + 8, 10, '#222'); return; }
    const part = n.n.length > 8 && n.n.includes('・') ? [n.n.split('・')[0], n.n.split('・').slice(1).join('・')] : [n.n];
    let y = q[1] + radius(n) + 9; if (n.rd) { txt(n.rd, q[0], y, 9, '#222'); y += 10; }
    for (const s of part) { ctx.font = `900 12px ${FN}`; const w = ctx.measureText(s).width, m = Math.min(w, 92); txt(s, clamp(q[0], m / 2 + 2, vw - m / 2 - 2), y, w > 92 ? Math.max(9, 12 * 92 / w) : 12, '#222'); y += 11; }
  }
  function march(g, T) { // 進軍: 兵の 小さな 列
    const ia = g.path[g.leg], ib = g.path[g.leg + 1], a = P[ia], b = P[ib], p = Math.min(1, g.p); let x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, dir = ux >= 0 ? 1 : -1, key = g.own === 1 ? colKey(col) : 'enemy', tag = g.own === 1 ? col.main : FOE;
    const sea = W.E.some(e => e.sea && (e.a === ia && e.b === ib || e.a === ib && e.b === ia));
    if (g.k === 'tank' || g.k === 'horse') { x += -uy * 13; y += ux * 13; const j = g.k === 'horse' ? Math.abs(Math.sin(T * 16)) * 3 : 0; ctx.fillStyle = tag + '99'; ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 5, 0, 0, 7); ctx.fill(); drawSpr(ctx, sea ? 'ship' : g.k, key, x, y + 12 - j, 0.8, dir); hpBar(x, y + 15, 26, g.n / (g.mx || g.n), '#39d06a'); }
    else if (g.fly) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 10, 18, 5, 0, 0, 7); ctx.fill(); drawSpr(ctx, g.k === 'heli' ? 'heli' : 'trans', key, x, y - 18 + Math.sin(T * 8) * 2, g.k === 'heli' ? 1.1 : 0.8, dir, 0, 1, true); if (g.k === 'heli') hpBar(x, y - 2, 26, g.n / (g.mx || g.n), '#39d06a'); }
    else if (sea) drawSpr(ctx, 'ship', key, x, y + 10 + Math.sin(T * 4) * 1.5, 0.7, dir);
    else {
      const k = Math.min(6, Math.max(1, Math.ceil(g.n / 4)));
      for (let i = k - 1; i >= 0; i--) {
        const bk = 10 * Math.floor(i / 2), sd = k > 1 ? (i % 2 ? 6 : -6) : 0, qx = x - ux * bk - uy * sd, qy = y - uy * bk + ux * sd;
        ctx.fillStyle = tag + '99'; ctx.beginPath(); ctx.ellipse(qx, qy + 8, 8, 3, 0, 0, 7); ctx.fill(); drawSpr(ctx, 'inf', key, qx, qy + 9 - Math.abs(Math.sin(T * 10 + i)) * 2.5, 0.5, dir);
      }
    }
  }
  function tagOf(g) { if (g.k && !g.inf) return; // 兵の 数の ふだ(街の 数字に かぶる 間は 出さない)
    const a = P[g.path[g.leg]], b = P[g.path[g.leg + 1]], p = Math.min(1, g.p), x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p, tag = g.own === 1 ? col.main : FOE;
    if (!g.fly && P.some(q => Math.hypot(q[0] - x, q[1] - y + 24) < R + 8)) return;
    const s = String(Math.max(1, Math.round(g.k ? g.inf : g.n))), by = y - (g.fly ? 40 : 28); ctx.font = `900 14px ${FN}`; const w = ctx.measureText(s).width + 10;
    ctx.fillStyle = tag; roundRect(ctx, x - w / 2, by - 9, w, 18, 8); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(s, x, by + 1);
  }
  function missile(m, T) { // ねらわれた 街: しるしと のこりの びょう。さいごに 上から おちる
    const q = P[m.i], r = R + 12 + Math.sin(T * 12) * 2; ctx.lineWidth = 4; ctx.strokeStyle = '#ff3b2f'; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 7); ctx.stroke();
    for (let a = 0; a < 4; a++) { const c = Math.cos(a * Math.PI / 2), s = Math.sin(a * Math.PI / 2); ctx.beginPath(); ctx.moveTo(q[0] + c * (r - 6), q[1] + s * (r - 6)); ctx.lineTo(q[0] + c * (r + 8), q[1] + s * (r + 8)); ctx.stroke(); }
    if (m.k === 'heli' || m.k === 'art') txt(m.k === 'heli' ? '🚁' : '💥', q[0], q[1] - r - 14, 22, '#ff3b2f', '#fff', 5);
    else if (m.t > 0.7) txt(String(Math.ceil(m.t)), q[0], q[1] - r - 12, 20, '#ff3b2f', '#fff', 5); else drawSpr(ctx, 'missile', m.own === 1 ? colKey(col) : 'enemy', q[0], q[1] - m.t * 320, 1, 1, Math.PI / 2, 1, true);
  }
  function sky(T) { // 天気の 見た目(数字が 読める くらいに うすく)
    const k = opt.setup.wx, tint = { snow: 'rgba(235,245,255,.16)', sand: 'rgba(214,160,70,.28)', rain: 'rgba(40,60,90,.2)', storm: 'rgba(40,60,90,.26)', heat: 'rgba(255,120,30,.16)', fog: 'rgba(225,232,238,.34)', squall: 'rgba(40,60,90,.24)' }[k];
    ctx.fillStyle = tint; ctx.fillRect(0, 0, vw, vh);
    if (k === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 46; i++) { const x = (i * 71 + T * (14 + i % 7 * 6)) % vw, y = (i * 53 + T * (40 + i % 5 * 14)) % vh; ctx.beginPath(); ctx.arc(x, y, 1.5 + i % 3, 0, 7); ctx.fill(); } }
    else if (k === 'sand' || k === 'fog') { ctx.fillStyle = k === 'sand' ? 'rgba(235,190,110,.2)' : 'rgba(255,255,255,.2)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse((i * 149 + T * (k === 'sand' ? 90 : 12)) % (vw + 260) - 130, (i * 83) % vh, 130, k === 'sand' ? 12 : 34, 0, 0, 7); ctx.fill(); } }
    else if (k !== 'heat') { ctx.strokeStyle = 'rgba(220,235,255,.5)'; ctx.lineWidth = 1.5; const sl = k === 'storm' ? 16 : 5; ctx.beginPath(); for (let i = 0; i < 60; i++) { const x = (i * 67 + T * (k === 'storm' ? 260 : 60)) % (vw + 20), y = (i * 47 + T * 420) % vh; ctx.moveTo(x, y); ctx.lineTo(x + sl, y + 14); } ctx.stroke(); }
  }
  function demo(T) { // はじめの お手本: 指が 動く
    const s = N.find(n => n.own === 1), m = s && s.nb.map(k => N[k]).filter(n => !n.own).sort((a, b) => a.t - b.t)[0]; if (!m) return;
    const p = (T * 0.7) % 1, a = P[s.i], b = P[m.i]; ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1; ctx.font = '34px sans-serif'; ctx.fillText('👆', a[0] + (b[0] - a[0]) * p + 4, a[1] + (b[1] - a[1]) * p + 20); ctx.globalAlpha = 1;
  }
  function effects(dt) {
    for (const f of fx) {
      f.t += dt; const p = f.t / f.T; if (p >= 1) continue;
      if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; ctx.globalAlpha = 1 - p; dot(f.x, f.y, 3.5 * (1 - p * 0.5), f.c); }
      else if (f.k === 'b' && f.big) { const x = f.x + (f.x2 - f.x) * p, y = f.y + (f.y2 - f.y) * p - Math.sin(p * Math.PI) * 34; dot(x, y, 7, '#fff'); dot(x, y, 5.5, '#333'); if (p > 0.93 && f.hit) { f.hit(); f.hit = null; } }
      else if (f.k === 'b') { dot(f.x + (f.x2 - f.x) * p, f.y + (f.y2 - f.y) * p - Math.sin(p * Math.PI) * 22, 5, '#fff'); dot(f.x + (f.x2 - f.x) * p, f.y + (f.y2 - f.y) * p - Math.sin(p * Math.PI) * 22, 3.5, f.c); }
      else if (f.k === 'r') { ctx.globalAlpha = 1 - p; ctx.lineWidth = 8 * (1 - p) + 1; ctx.strokeStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, R + p * 60, 0, 7); ctx.stroke(); }
      else { ctx.globalAlpha = Math.min(1, (1 - p) * 2); txt(f.s, clamp(f.x, 40, vw - 40), f.y - p * 18, 17, f.c, '#22252c', 5); }
    }
    ctx.globalAlpha = 1; for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].T) fx.splice(i, 1);
  }
}
