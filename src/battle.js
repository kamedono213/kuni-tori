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
const SPR_SRC = { inf: { f: 'img/inf.png', face: 1, h: 58 }, horse: { f: 'img/horse.png', face: 1, h: 64 }, sniper: { f: 'img/sniper.png', face: -1, h: 34 }, guard: { f: 'img/guard.png', face: 1, h: 62 }, tank: { f: 'img/tank.png', face: -1, h: 50 }, art: { f: 'img/art.png', face: -1, h: 46 }, bike: { f: 'img/bike.png', face: 1, h: 46 }, apc: { f: 'img/apc.png', face: -1, h: 50 }, heavy: { f: 'img/heavy.png', face: 1, h: 56 }, eng: { f: 'img/eng.png', face: -1, h: 46 }, medic: { f: 'img/medic.png', face: -1, h: 46 }, supply: { f: 'img/supply.png', face: -1, h: 46 }, panjan: { f: 'img/panjan.png', face: 1, h: 50 }, heli: { f: 'img/heli.png', face: -1, h: 48 }, trans: { f: 'img/trans.png', face: -1, h: 44 }, jet: { f: 'img/jet.png', face: -1, h: 40, tint: true }, drone: { f: 'img/drone.png', face: 1, h: 30 }, missile: { f: 'img/missile.png', face: -1, h: 28 }, bomber: { f: 'img/bomber.png', face: 1, h: 38 }, ship: { f: 'img/ship.png', face: -1, h: 46 }, sub: { f: 'img/sub.png', face: 1, h: 38 }, goei: { f: 'img/goei.png', face: -1, h: 46 }, carrier: { f: 'img/carrier.png', face: -1, h: 50 } }; // 絵は ぜんぶ いらすとや(README に 出典)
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
// 1つの ユニットを かく。足もとに 自分の 色の かげ(どっちの 軍か ひと目で わかる)
function drawUnit(ctx, a, T, col) {
  const t = a.t === 'elite' ? 'inf' : a.t, src = SPR_SRC[t], u = UNITS[a.t], dir = a.s ? -1 : 1, dead = a.alive ? 0 : a.dieT;
  if (!src || (dead && a.gone)) return;
  const cls = u.cls, air = cls === 'air', sea = cls === 'sea';
  const depth = air || sea ? 1 : 0.85 + (a.y - 225) / 105 * 0.3;
  const s = depth * (a.t === 'elite' ? 1.12 : 1) * (a.k > 1 ? 1.08 : 1);
  let y = a.y, rot = 0, al = 1;
  if (!dead) { if (cls === 'light') y -= Math.abs(Math.sin(T * 8 + a.x * 0.1)) * 1.5; else if (air) y += Math.sin(T * 3 + a.x) * 3; else if (sea) y += Math.sin(T * 2 + a.x) * 2; }
  else { al = Math.max(0, 1 - Math.max(0, dead - 0.6) * 1.5); if (air) { y += dead * 120; rot = dead * 1.5 * dir; } else if (cls === 'light') rot = -dir * Math.min(1.3, dead * 4); }
  if (!air && !dead) { ctx.fillStyle = (col.main || '#888') + '88'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 20 * s, 5 * s, 0, 0, 7); ctx.fill(); }
  if (air && !dead) { ctx.fillStyle = (col.main || '#888'); ctx.beginPath(); ctx.arc(a.x, y - src.h * s * 0.5 - 6, 4, 0, 7); ctx.fill(); }
  const key = dead && cls !== 'light' ? 'dead' : colKey(col);
  const w = drawSpr(ctx, t, key, a.x, y, s, dir, rot, al, air);
  if (a.fire > 0 && w && !dead) flash(ctx, a.x + dir * w * 0.5, y - (air ? 0 : src.h * s * 0.55), 5);
  if (!dead && a.t === 'elite') { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', a.x, y - src.h * s - 4); }
  if (dead && cls !== 'light' && !air) { ctx.fillStyle = `rgba(80,80,80,${0.5 * Math.max(0, 1 - dead / 2)})`; ctx.beginPath(); ctx.arc(a.x, a.y - 40 - dead * 18, 9 + dead * 6, 0, 7); ctx.fill(); }
  if (a.alive && a.hit > 0) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(a.x, y - (air ? 0 : 16), 14, 0, 7); ctx.fill(); }
  if (a.alive && a.k > 1) { ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; const tx = '×' + Math.ceil(a.k * a.hp / a.max); ctx.strokeText(tx, a.x, a.y + 15); ctx.fillStyle = '#222'; ctx.fillText(tx, a.x, a.y + 15); }
}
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
// バトルの 画面。opt = { me, foe, my:{army,lv,deck}, en:{army,lv,tier,need,defMul}, coast, terrain, title, myCol, wx, done(result) }
let battleSpeed = 1, battleAuto = false;
function battleScreen(opt) {
  const B = makeBattle(opt.my, opt.en, Math.random, { coast: opt.coast });
  if (opt.wx && opt.wx.apply) opt.wx.apply(B);
  B.auto = battleAuto;
  const slots = B.SD[0].types;
  show(`<div class="bhead"><button class="btn sm" id="quit" data-noconfirm>🏳️</button>
      <div class="bside">${flagImg(opt.me, 'bfl')}<div class="hpb"><i id="hpL"></i></div></div>
      <div class="bmid"><b class="btitle">${esc(opt.title)}</b><div class="enb"><i id="enI"></i><span id="enT"></span></div></div>
      <div class="bside r"><div class="hpb r"><i id="hpR"></i></div>${flagImg(opt.foe, 'bfl')}</div>
      <button class="btn sm" id="spd">⏩×${battleSpeed}</button><button class="btn sm ${battleAuto ? 'on' : ''}" id="auto">🤖</button></div>
    <div class="bstage" id="stage">${opt.wx ? `<div class="wxb">${esc(opt.wx.icon + ' ' + opt.wx.say)}</div>` : ''}</div>
    <div class="bfoot">${slots.map(t => `<button class="ub" data-t="${t}" data-noconfirm><img src="${unitPic(t, opt.myCol)}" alt=""><b>⚡${fmt(B.ecost(0, t))}</b><small>×<span>${fmt(B.SD[0].stock[t])}</span></small><i class="cdv"></i></button>`).join('')}
      <button class="ub sp" id="spAir" data-noconfirm><span class="spi">✈️</span><b>くうしゅう</b></button><button class="ub sp" id="spHelp" data-noconfirm><span class="spi">📣</span><b>えんぐん</b></button></div>`, 'is-battle');
  const st = makeStage($('#stage'), 800, 400), ctx = st.ctx;
  B.onShot = t => BSE.shot(UNITS[t].cls === 'veh' ? 'tank' : UNITS[t].splash ? 'art' : 'inf'); B.onBoom = b => BSE.boom(b);
  B.onDeploy = s => { if (!s) SE.play('select'); };
  const myCol = COLORS[opt.myCol] || COLORS.red;
  const fl = [opt.me, opt.foe].map(c => { const im = new Image(); im.src = flagUrl(c); return im; });
  let over = 0, sent = false;
  $('#spd').onclick = () => { battleSpeed = battleSpeed === 1 ? 2 : battleSpeed === 2 ? 3 : 1; $('#spd').textContent = `⏩×${battleSpeed}`; SE.play('select'); };
  $('#auto').onclick = () => { battleAuto = B.auto = !B.auto; $('#auto').classList.toggle('on', B.auto); SE.play('select'); toast(B.auto ? '🤖 おまかせで 出撃するよ' : '🤖 おまかせ おわり'); };
  $('#quit').onclick = async () => { if (B.end) return; if (await ask('<b>にげる?</b><p class="kn">へいは みんな もどってくるよ</p>', 'にげる', 'たたかう')) { cleanup(); opt.done(null); } };
  const btns = [...app().querySelectorAll('.ub[data-t]')];
  btns.forEach(b => { b.onclick = () => { if (!B.deploy(0, b.dataset.t)) SE.play('ng'); }; });
  // ひっさつは 1回だけ
  const useSp = k => { if (B.end || B.usedSp) return; B.usedSp = k; B.special(k); SE.play(k === 'air' ? 'clear' : 'star'); $('#spAir').disabled = $('#spHelp').disabled = true; };
  $('#spAir').onclick = () => useSp('air'); $('#spHelp').onclick = () => useSp('help');
  SE.play('start');
  const S0 = B.SD[0], S1 = B.SD[1];
  const stop = loop((dt, T) => {
    for (let i = 0; i < battleSpeed; i++) B.step(dt);
    st.reset(); draw(T);
    $('#hpL').style.width = S0.base / S0.baseMax * 100 + '%'; $('#hpR').style.width = S1.base / S1.baseMax * 100 + '%';
    $('#enI').style.width = S0.en / S0.cap * 100 + '%'; $('#enT').textContent = `⚡ ${fmt(S0.en)}  のこり ${Math.max(0, Math.ceil(TMAX - B.t))}びょう`;
    for (const b of btns) { const t = b.dataset.t, cd = Math.max(0, S0.cdl[t] || 0); b.classList.toggle('no', !B.canDeploy(0, t)); b.querySelector('.cdv').style.height = cd / B.cdOf(t) * 100 + '%'; b.querySelector('span').textContent = fmt(S0.stock[t]); }
    if (B.end && !sent) { over += dt; if (over > 1.5) { sent = true; opt.done({ win: B.end.win, sp: !!B.usedSp, deadL: B.dead(0), deadR: B.dead(1) }); } }
  });
  cleanup = () => { stop(); st.stop(); };
  const TC = { cold: ['#b9d7ef', '#eef6ff', '#f4f8fb', '#d6e4ee', '#c9d6e2'], desert: ['#ffd9a0', '#fff1d6', '#f0d28c', '#d9b25e', '#d8b77a'], mount: ['#9ccdf2', '#e2f1fb', '#a9c77c', '#7f9f55', '#8c8f99'] }[opt.terrain] || ['#8fd0ff', '#d8f0ff', '#9ccf6a', '#6fae45', '#7fb889'];
  function fort(x, s, col, frac, hit) {
    const d = s ? -1 : 1;
    ctx.save(); if (hit) ctx.translate((Math.random() - 0.5) * 4, 0);
    ctx.fillStyle = frac > 0 ? '#9a8f80' : '#5d5750'; ctx.strokeStyle = '#3b352f'; ctx.lineWidth = 2;
    const x0 = x - 40, h = 150 * (0.35 + 0.65 * Math.max(0, frac));
    ctx.fillRect(x0, 330 - h, 80, h); ctx.strokeRect(x0, 330 - h, 80, h);
    for (let i = 0; i < 4; i++) { ctx.fillRect(x0 + i * 22, 330 - h - 12, 14, 12); ctx.strokeRect(x0 + i * 22, 330 - h - 12, 14, 12); }
    ctx.fillStyle = '#3b352f'; ctx.beginPath(); ctx.arc(x, 330, 16, Math.PI, 0); ctx.fill();
    ctx.fillStyle = col.main || '#888'; ctx.fillRect(x0, 330 - h + 10, 80, 8);
    const im = fl[s]; ctx.fillStyle = '#555'; ctx.fillRect(x - 2, 330 - h - 70, 3, 60);
    if (im.complete && im.naturalWidth) { const fh = 34, fw = fh * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, d > 0 ? x + 1 : x - 1 - fw, 330 - h - 70 + Math.sin(B.t * 3) * 1.5, fw, fh); }
    ctx.restore();
  }
  function draw(T) {
    const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, TC[0]); g.addColorStop(0.45, TC[1]); g.addColorStop(0.46, TC[2]); g.addColorStop(1, TC[3]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 800, 400);
    const mh = opt.terrain === 'mount' ? 4 : 1; ctx.fillStyle = TC[4]; ctx.beginPath(); ctx.moveTo(0, 185); for (let x = 0; x <= 800; x += 40) ctx.lineTo(x, 172 - (mh - 1) * 20 + (Math.sin(x * 0.013) * 14 + Math.sin(x * 0.041) * 6) * mh); ctx.lineTo(800, 190); ctx.fill();
    if (B.coast) { ctx.fillStyle = '#4aa3df'; ctx.fillRect(0, 345, 800, 55); ctx.fillStyle = '#ffffff55'; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.ellipse((i * 73 + T * 20) % 820 - 10, 360 + (i % 3) * 13, 14, 2, 0, 0, 7); ctx.fill(); } ctx.fillStyle = '#f2e3a6'; ctx.fillRect(0, 340, 800, 6); }
    fort(LANE.X0 - 10, 0, myCol, S0.base / S0.baseMax, S0.hitT > 0);
    fort(LANE.X1 + 10, 1, ENEMY_COL, S1.base / S1.baseMax, S1.hitT > 0);
    if (opt.wx) drawWx(ctx, T, opt.wx.k, 'back');
    const list = B.sp.slice().sort((a, b) => (UNITS[a.t].cls === 'air' ? 1000 : a.y) - (UNITS[b.t].cls === 'air' ? 1000 : b.y));
    for (const a of list) { if (!a.alive && a.dieT > 1.6) continue; drawUnit(ctx, a, T, a.s ? ENEMY_COL : myCol); }
    for (const sh of B.shots) {
      const p = sh.t / sh.T, x = sh.x0 + (sh.x1 - sh.x0) * p, y = sh.y0 + (sh.y1 - sh.y0) * p - (sh.art ? Math.sin(p * Math.PI) * 90 : 0);
      ctx.fillStyle = sh.art ? '#333' : '#ffcf3a'; ctx.beginPath(); ctx.arc(x, y, sh.art ? 4.5 : 2.5, 0, 7); ctx.fill();
    }
    for (const b of B.booms) { const r = (b.big ? 34 : 12) * (0.4 + b.t * 1.4); ctx.fillStyle = `rgba(255,${150 + b.t * 150 | 0},60,${1 - b.t / 0.6})`; ctx.beginPath(); ctx.arc(b.x, b.y - 6, r, 0, 7); ctx.fill(); }
    if (opt.wx) drawWx(ctx, T, opt.wx.k, 'front');
    const big = (tx, y, size) => { ctx.font = `900 ${size}px "M PLUS Rounded 1c",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(tx, 400, y); ctx.fillStyle = '#fff'; ctx.fillText(tx, 400, y); ctx.textBaseline = 'alphabetic'; };
    if (B.air) { B.air.t += 1 / 60; if (B.air.t < 1.5) for (let i = 0; i < 3; i++) drawSpr(ctx, 'jet', colKey(myCol), -80 + B.air.t * 700 + i * 50, 60 + i * 25, 1, 1, 0, 1, true); }
    if (B.help) { B.help.t += 1 / 60; if (B.help.t < 2) big('⚡ まんたん!', 120, 30); }
    if (B.t < 2.5 && !B.end) big(B.t < 1.2 ? 'ユニットを 出そう!' : 'てきの 陣地を こわせ!', 120, 30);
    if (B.end) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 150, 800, 100); ctx.font = '900 56px "M PLUS Rounded 1c",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; const tx = B.end.win ? 'かった!' : 'まけた…'; ctx.strokeText(tx, 400, 200); ctx.fillStyle = B.end.win ? '#ffd84a' : '#cfd8ff'; ctx.fillText(tx, 400, 200); ctx.textBaseline = 'alphabetic'; }
  }
}
// 天気の 見た目(雪・雨・砂・きり・台風の 風)
function drawWx(ctx, T, k, layer) {
  const P = (n, f) => { for (let i = 0; i < n; i++) f(i, (i * 137.5) % 800, (i * 89.3) % 400); };
  if (layer === 'back') {
    if (k === 'fog') { ctx.fillStyle = 'rgba(235,240,245,.35)'; ctx.fillRect(0, 0, 800, 400); }
    if (k === 'sand') { ctx.fillStyle = 'rgba(214,170,90,.35)'; ctx.fillRect(0, 0, 800, 400); }
    if (k === 'rain' || k === 'squall' || k === 'storm') { ctx.fillStyle = 'rgba(40,60,90,.25)'; ctx.fillRect(0, 0, 800, 400); }
    if (k === 'heat') { ctx.fillStyle = 'rgba(255,120,40,.18)'; ctx.fillRect(0, 0, 800, 400); ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(700, 50, 30, 0, 7); ctx.fill(); }
    return;
  }
  if (k === 'snow') { ctx.fillStyle = '#fff'; P(90, (i, x, y) => { const yy = (y + T * (40 + i % 5 * 8)) % 400, xx = (x + Math.sin(T + i) * 20 + T * 30) % 800; ctx.beginPath(); ctx.arc(xx, yy, 2 + i % 3, 0, 7); ctx.fill(); }); }
  if (k === 'rain' || k === 'squall' || k === 'storm') { ctx.strokeStyle = 'rgba(200,220,255,.7)'; ctx.lineWidth = 1.5; const wind = k === 'storm' ? 40 : 8; P(110, (i, x, y) => { const yy = (y + T * 420) % 400, xx = (x - T * wind * 6 + 1600) % 800; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - wind * 0.4, yy + 14); ctx.stroke(); }); if (k === 'squall' && Math.sin(T * 1.7) > 0.985) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(0, 0, 800, 400); } }
  if (k === 'sand') { ctx.fillStyle = 'rgba(190,140,70,.55)'; P(80, (i, x, y) => { const xx = (x - T * (160 + i % 4 * 40) + 1600) % 800; ctx.fillRect(xx, y, 6 + i % 5, 2); }); }
  if (k === 'fog') { ctx.fillStyle = 'rgba(240,244,248,.28)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse((i * 260 + T * 15) % 1000 - 100, 230 + i * 30, 220, 45, 0, 0, 7); ctx.fill(); } }
}
