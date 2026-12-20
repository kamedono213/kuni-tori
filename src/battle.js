// ---------- 兵・戦車の 絵(自作。キャンバスに 図形で 描く)と バトルの 画面
// 音: 撃つ音・ばくはつの 音(Web Audio のノイズ)。「音なし」の 設定は SE と 同じ
const BSE = (() => {
  let c = null, buf = null, last = 0;
  const muted = () => { try { return localStorage.getItem('se-muted:' + location.pathname) === '1'; } catch (e) { return false; } };
  const ac = () => { if (!c) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; c = new C(); } if (c.state === 'suspended') c.resume(); return c; };
  const noise = (dur, f, vol) => {
    const a = ac(); if (!a || muted()) return;
    if (!buf) { buf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
    s.buffer = buf; fl.type = 'lowpass'; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl).connect(g).connect(a.destination); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  };
  return {
    shot(type) { const now = performance.now(); if (now - last < 45) return; last = now; if (type === 'tank') noise(0.25, 900, 0.35); else if (type === 'art') noise(0.35, 500, 0.4); else noise(0.07, 2600, 0.12); },
    boom(big) { noise(big ? 0.6 : 0.25, big ? 320 : 700, big ? 0.45 : 0.2); },
  };
})();

// 兵・戦車・大砲・ヘリ・船の 絵は「いらすとや」の 素材(https://www.irasutoya.com/ 規約: 非商用は 無料・加工OK)。
// 自分の 色(赤・青・緑)と てき(灰色)は、迷彩の 緑の 部分の 色を 変えて 作る
const SPR_SRC = { inf: { f: 'img/inf.png', face: 1, h: 58 }, tank: { f: 'img/tank.png', face: -1, h: 50 }, art: { f: 'img/art.png', face: -1, h: 46 }, heli: { f: 'img/heli.png', face: -1, h: 48 }, ship: { f: 'img/ship.png', face: -1, h: 44 }, jet: { f: 'img/jet.png', face: -1, h: 40, tint: true } }; // 戦闘機: いらすとや「戦闘機のイラスト」(灰色の 体に 色を つける)
const SPR = {}; // SPR[type][色の名前] = canvas
const SPR_HUE = { red: 2, blue: 218, green: null, enemy: 'khaki', dead: 'gray' };
const hsl2rgb = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, X = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [a, b, d] = h < 60 ? [c, X, 0] : h < 120 ? [X, c, 0] : h < 180 ? [0, c, X] : h < 240 ? [0, X, c] : h < 300 ? [X, 0, c] : [c, 0, X]; return [(a + m) * 255, (b + m) * 255, (d + m) * 255]; };
function recolor(img, mode, tint) {
  const H = 160, W = Math.round(img.naturalWidth * H / img.naturalHeight), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  if (mode === null && !tint) return cv;
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
    if (mode === 'gray') { const v = (0.3 * r + 0.59 * g + 0.11 * b) * 200; p[i] = p[i + 1] = p[i + 2] = v; continue; }
    if (tint && mode !== 'gray' && dd < 0.12 && l > 0.3 && l < 0.85) { const q = hsl2rgb(mode === null ? 125 : mode === 'khaki' ? 38 : mode, mode === 'khaki' ? 0.25 : 0.55, l * 0.9); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; continue; }
    if (mode === null) continue;
    if (dd < 0.06) continue;
    const s = dd / (1 - Math.abs(2 * l - 1) || 1);
    let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; if (h < 0) h += 360;
    if (h < 50 || h > 175) continue; // 迷彩の 緑・オリーブ だけ 変える(はだ・まど などは そのまま)
    let nh, ns = s, nl = l;
    if (mode === 'khaki') { nh = 38; ns = s * 0.35; } else { nh = (mode + (h - 100) * 0.4 + 360) % 360; ns = Math.min(1, s * 1.7 + 0.3); nl = clamp(l * 1.1, 0.3, 0.6); }
    const c = (1 - Math.abs(2 * nl - 1)) * ns, X = c * (1 - Math.abs((nh / 60) % 2 - 1)), m = nl - c / 2;
    const [a, bb, cc] = nh < 60 ? [c, X, 0] : nh < 120 ? [X, c, 0] : nh < 180 ? [0, c, X] : nh < 240 ? [0, X, c] : nh < 300 ? [X, 0, c] : [c, 0, X];
    p[i] = (a + m) * 255; p[i + 1] = (bb + m) * 255; p[i + 2] = (cc + m) * 255;
  }
  x.putImageData(d, 0, 0); return cv;
}
const SPRITES_READY = Promise.all(Object.entries(SPR_SRC).map(([t, s]) => new Promise(res => {
  const im = new Image(); im.onload = () => { SPR[t] = {}; for (const k in SPR_HUE) SPR[t][k] = recolor(im, SPR_HUE[k], s.tint); res(); }; im.onerror = () => res(); im.src = s.f;
})));
// 絵を 足もと(x, y)に 置く。dir=1 で 右向き
function drawSpr(ctx, t, key, x, y, s, dir, rot, alpha, mid) {
  const im = SPR[t] && SPR[t][key]; if (!im) return 0;
  const h = SPR_SRC[t].h * s, w = im.width * h / im.height;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.scale(dir * SPR_SRC[t].face, 1); ctx.drawImage(im, -w / 2, mid ? -h / 2 : -h, w, h); ctx.restore();
  return w;
}
const colKey = col => col === ENEMY_COL ? 'enemy' : Object.keys(COLORS).find(k => COLORS[k] === col) || 'red';
const flash = (ctx, x, y, r) => { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
function drawInf(ctx, x, y, s, dir, col, t, fire, dead) {
  const bob = dead ? 0 : Math.abs(Math.sin(t * 8 + x)) * 1.5;
  const w = drawSpr(ctx, 'inf', colKey(col), x, y - bob, s, dir, dead ? -dir * Math.min(1.3, dead * 4) : 0, dead ? Math.max(0, 1 - Math.max(0, dead - 0.6) * 1.5) : 1);
  if (fire && w) flash(ctx, x + dir * w * 0.55, y - SPR_SRC.inf.h * s * 0.42, 4);
  if (dead > 0.25) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, dead - 0.6) * 1.5); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#666'; ctx.lineWidth = 1; ctx.fillRect(x - 14, y - 40, 10, 7); ctx.strokeRect(x - 14, y - 40, 10, 7); ctx.fillStyle = '#666'; ctx.fillRect(x - 15, y - 40, 1.5, 22); ctx.restore(); } // しろい はた(こうさん)
}
function drawTank(ctx, x, y, s, dir, col, t, fire, dead) {
  const w = drawSpr(ctx, 'tank', dead ? 'dead' : colKey(col), x, y, s, dir, 0, dead ? Math.max(0, 1 - Math.max(0, dead - 0.8) * 1.2) : 1);
  if (fire && w) flash(ctx, x + dir * w * 0.55, y - SPR_SRC.tank.h * s * 0.72, 6);
  if (dead) { ctx.fillStyle = `rgba(80,80,80,${0.5 * Math.max(0, 1 - dead / 2)})`; ctx.beginPath(); ctx.arc(x + Math.sin(dead * 3) * 4, y - 40 - dead * 18, 9 + dead * 6, 0, 7); ctx.fill(); }
}
function drawArt(ctx, x, y, s, dir, col, t, fire, dead) {
  const w = drawSpr(ctx, 'art', dead ? 'dead' : colKey(col), x, y, s, dir, 0, dead ? Math.max(0, 1 - Math.max(0, dead - 0.6) * 1.5) : 1);
  if (fire && w) flash(ctx, x + dir * w * 0.5, y - SPR_SRC.art.h * s * 0.85, 7);
  if (!dead) drawInf(ctx, x - dir * (w * 0.55 + 6), y, s * 0.8, dir, col, 0, false, 0);
}
function drawHeli(ctx, x, y, s, dir, col, t, fire, dead) {
  const w = drawSpr(ctx, 'heli', colKey(col), x, y + (dead ? dead * 120 : Math.sin(t * 3 + x) * 3), s, dir, dead ? dead * 2 : 0, dead ? Math.max(0, 1 - dead * 1.2) : 1, true);
  if (fire && w) flash(ctx, x + dir * w * 0.5, y + 6, 4);
}
function drawJet(ctx, x, y, s, dir, col, t, fire, dead) {
  const w = drawSpr(ctx, 'jet', colKey(col), x, y + (dead ? dead * 140 : Math.sin(t * 2 + x) * 4), s, dir, dead ? dead * 1.5 : 0, dead ? Math.max(0, 1 - dead * 1.2) : 1, true);
  if (fire && w) flash(ctx, x + dir * w * 0.5, y + 4, 4);
}
function drawElite(ctx, x, y, s, dir, col, t, fire, dead) {
  drawInf(ctx, x, y, s * 1.12, dir, col, t, fire, dead);
  if (!dead) { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', x, y - SPR_SRC.inf.h * s * 1.12 - 4); }
}
const DRAW = { inf: drawInf, tank: drawTank, art: drawArt, heli: drawHeli, jet: drawJet, elite: drawElite };
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// キャンバスを 箱に 合わせる(W×H の 絵を 入るだけ 大きく)
function makeStage(box, W, H) {
  const cv = document.createElement('canvas'); cv.className = 'gcv'; box.appendChild(cv);
  const ctx = cv.getContext('2d'); let sc = 1, dpr = 1;
  const fit = () => {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
    sc = Math.min(r.width / W, r.height / H); dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = W * sc + 'px'; cv.style.height = H * sc + 'px';
    cv.width = Math.round(W * sc * dpr); cv.height = Math.round(H * sc * dpr);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); fit();
  return { cv, ctx, W, H, reset: () => ctx.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0), stop: () => ro.disconnect() };
}
function loop(fn) {
  let id = 0, last = performance.now(), alive = true;
  const step = t => { if (!alive) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t / 1000); if (alive) id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  return () => { alive = false; cancelAnimationFrame(id); };
}

// バトルの 画面。opt = { me, foe, my:{army,lv}, en:{army,lv}, sea, title, myCol, done(result) }
let battleSpeed = 1;
function battleScreen(opt) {
  show(`<div class="bhead"><div class="bside">${flagImg(opt.me, 'bfl')}<b id="cL"></b></div>
      <div class="bmid"><b class="btitle">${esc(opt.title)}</b><div class="tbar"><i id="tb"></i></div></div>
      <div class="bside r"><b id="cR"></b>${flagImg(opt.foe, 'bfl')}</div></div>
    <div class="bstage" id="stage"></div>
    <div class="bfoot"><button class="btn sm" id="quit">🏳️ にげる</button><button class="btn sm sp" id="spAir">✈️ くうしゅう</button><button class="btn sm sp" id="spHelp">📣 えんぐん</button><button class="btn sm" id="spd">⏩ ×${battleSpeed}</button></div>`, 'is-battle');
  const st = makeStage($('#stage'), 800, 400), ctx = st.ctx;
  const B = makeBattle(opt.my, opt.en);
  B.onShot = t => BSE.shot(t); B.onBoom = b => BSE.boom(b);
  const myCol = COLORS[opt.myCol] || COLORS.red;
  let over = 0, sent = false;
  $('#spd').onclick = () => { battleSpeed = battleSpeed === 1 ? 2 : battleSpeed === 2 ? 4 : 1; $('#spd').textContent = `⏩ ×${battleSpeed}`; SE.play('select'); };
  $('#quit').onclick = () => opt.done(null);
  // ひっさつは 1回だけ(くうしゅう: てきが あつまった 時が ねらいめ / えんぐん: なかまが へった 時に)
  const useSp = k => { if (B.end || B.usedSp) return; B.usedSp = k; B.special(k); SE.play(k === 'air' ? 'clear' : 'star'); $('#spAir').disabled = $('#spHelp').disabled = true; };
  $('#spAir').onclick = () => useSp('air'); $('#spHelp').onclick = () => useSp('help');
  const count = s => B.sp.filter(a => a.s === s && a.alive).reduce((n, a) => n + Math.ceil(a.k * a.hp / a.max), 0);
  SE.play('start');
  const stop = loop((dt, T) => {
    for (let i = 0; i < battleSpeed; i++) B.step(dt);
    st.reset(); draw(T);
    $('#cL').textContent = count(0); $('#cR').textContent = count(1);
    $('#tb').style.width = Math.min(100, B.t / TMAX * 100) + '%';
    if (B.end && !sent) { over += dt; if (over > 1.3) { sent = true; opt.done({ win: B.end.win, sp: !!B.usedSp, deadL: B.dead(0), deadR: B.dead(1) }); } }
  });
  cleanup = () => { stop(); st.stop(); };
  function draw(T) {
    // そら・やま・じめん
    const TC = { cold: ['#b9d7ef', '#eef6ff', '#f4f8fb', '#d6e4ee', '#c9d6e2'], desert: ['#ffd9a0', '#fff1d6', '#f0d28c', '#d9b25e', '#d8b77a'], mount: ['#9ccdf2', '#e2f1fb', '#a9c77c', '#7f9f55', '#8c8f99'] }[opt.terrain] || ['#8fd0ff', '#d8f0ff', '#9ccf6a', '#6fae45', '#7fb889'];
    const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, TC[0]); g.addColorStop(0.45, TC[1]); g.addColorStop(0.46, TC[2]); g.addColorStop(1, TC[3]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 800, 400);
    const mh = opt.terrain === 'mount' ? 4 : 1; ctx.fillStyle = TC[4]; ctx.beginPath(); ctx.moveTo(0, 185); for (let x = 0; x <= 800; x += 40) ctx.lineTo(x, 172 - (mh - 1) * 20 + (Math.sin(x * 0.013) * 14 + Math.sin(x * 0.041) * 6) * mh); ctx.lineTo(800, 190); ctx.fill();
    if (opt.sea) { ctx.fillStyle = '#4aa3df'; ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(120, 180); ctx.quadraticCurveTo(80, 300, 140, 400); ctx.lineTo(0, 400); ctx.fill(); ctx.fillStyle = '#f2e3a6'; ctx.beginPath(); ctx.moveTo(120, 180); ctx.lineTo(150, 180); ctx.quadraticCurveTo(110, 300, 175, 400); ctx.lineTo(140, 400); ctx.quadraticCurveTo(80, 300, 120, 180); ctx.fill(); drawShip(ctx, 50, 250, T, myCol); drawShip(ctx, 40, 350, T + 1, myCol); }
    ctx.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse((i * 97) % 800, 220 + (i * 53) % 170, 18, 5, 0, 0, 7); ctx.fill(); }
    // ユニット(奥から 手前へ)
    const list = B.sp.slice().sort((a, b) => (UNITS[a.t].air ? -1 : a.y) - (UNITS[b.t].air ? -1 : b.y));
    for (const a of list) {
      if (!a.alive && a.dieT > 1.6) continue;
      const s = UNITS[a.t].air ? 1 : 0.85 + (a.y - 215) / 150 * 0.35;
      DRAW[a.t](ctx, a.x, a.y, s * (a.t === 'inf' ? 1.1 : 1), a.s ? -1 : 1, a.s ? ENEMY_COL : myCol, T, a.fire > 0, a.alive ? 0 : a.dieT);
      if (a.alive && a.hit > 0) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(a.x, a.y - 16, 14, 0, 7); ctx.fill(); }
      if (a.alive && a.g > 1) { ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; const tx = '×' + Math.ceil(a.k * a.hp / a.max); ctx.strokeText(tx, a.x, a.y + 14); ctx.fillStyle = '#222'; ctx.fillText(tx, a.x, a.y + 14); }
    }
    for (const sh of B.shots) {
      const p = sh.t / sh.T, x = sh.x0 + (sh.x1 - sh.x0) * p, y = sh.y0 + (sh.y1 - sh.y0) * p - (sh.art ? Math.sin(p * Math.PI) * 90 : 0);
      ctx.fillStyle = sh.art ? '#333' : '#ffcf3a'; ctx.beginPath(); ctx.arc(x, y, sh.art ? 4.5 : 2.5, 0, 7); ctx.fill();
    }
    for (const b of B.booms) { const r = (b.big ? 34 : 12) * (0.4 + b.t * 1.4); ctx.fillStyle = `rgba(255,${150 + b.t * 150 | 0},60,${1 - b.t / 0.6})`; ctx.beginPath(); ctx.arc(b.x, b.y - 6, r, 0, 7); ctx.fill(); }
    if (B.air) { B.air.t += 1 / 60; if (B.air.t < 1.5) for (let i = 0; i < 3; i++) drawSpr(ctx, 'jet', colKey(myCol), -80 + B.air.t * 700 + i * 50, 60 + i * 25, 1, 1, 0, 1, true); }
    if (B.help) { B.help.t += 1 / 60; if (B.help.t < 2) { ctx.font = '900 30px "M PLUS Rounded 1c",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText('なかまが きた!', 200, 120); ctx.fillStyle = '#fff'; ctx.fillText('なかまが きた!', 200, 120); } }
    if (B.end) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 150, 800, 100); ctx.font = '900 56px "M PLUS Rounded 1c",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; const tx = B.end.win ? 'かった!' : 'まけた…'; ctx.strokeText(tx, 400, 200); ctx.fillStyle = B.end.win ? '#ffd84a' : '#cfd8ff'; ctx.fillText(tx, 400, 200); }
  }
}
function drawShip(ctx, x, y, T, col) { drawSpr(ctx, 'ship', colKey(col), x, y + 8 + Math.sin(T * 2 + x) * 3, 1, 1, 0, 1); }
