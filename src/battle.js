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

// 歩兵(横向き)。dir=1 で 右向き。col = { main, dark, light }
function drawInf(ctx, x, y, s, dir, col, t, fire, dead) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  if (dead) { ctx.rotate(-Math.min(1.4, dead * 5)); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, dead - 0.6) * 1.5); }
  const w = dead ? 0 : Math.sin(t * 9 + x) * 2;
  ctx.fillStyle = '#3d3d3d'; ctx.fillRect(-5, -10, 4, 10 + w * 0.3); ctx.fillRect(1, -10, 4, 10 - w * 0.3); // あし
  ctx.fillStyle = col.dark; ctx.fillRect(-6, -24, 12, 15); // からだ
  ctx.fillStyle = '#f1c9a0'; ctx.beginPath(); ctx.arc(1, -29, 5, 0, 7); ctx.fill(); // かお
  ctx.fillStyle = col.main; ctx.beginPath(); ctx.arc(0, -31, 7, Math.PI, 0); ctx.fill(); ctx.fillRect(-7, -32, 15, 3); // ヘルメット
  ctx.fillStyle = '#222'; ctx.fillRect(2, -20, 14, 3); ctx.fillRect(2, -20, 4, 6); // じゅう
  if (fire) { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.moveTo(16, -22); ctx.lineTo(24, -18.5); ctx.lineTo(16, -15); ctx.fill(); }
  if (dead > 0.25) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#666'; ctx.lineWidth = 1; ctx.fillRect(-12, -40, 10, 7); ctx.strokeRect(-12, -40, 10, 7); ctx.fillStyle = '#666'; ctx.fillRect(-13, -40, 1.5, 22); } // しろい はた(こうさん)
  ctx.restore();
}
function drawTank(ctx, x, y, s, dir, col, t, fire, dead) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, dead - 0.8) * 1.2);
  ctx.fillStyle = '#333'; roundRect(ctx, -24, -10, 48, 11, 5); ctx.fill(); // キャタピラ
  ctx.fillStyle = '#666'; for (let i = -18; i <= 18; i += 9) { ctx.beginPath(); ctx.arc(i + (dead ? 0 : (t * 20) % 9) - 4, -4.5, 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = dead ? '#555' : col.main; roundRect(ctx, -22, -21, 44, 12, 4); ctx.fill(); // からだ
  ctx.fillStyle = dead ? '#444' : col.dark; roundRect(ctx, -10, -31, 22, 12, 5); ctx.fill(); // とう
  ctx.fillRect(10, -28, 22, 4); // ほうしん
  if (fire) { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(35, -26, 6, 0, 7); ctx.fill(); }
  if (dead) { ctx.fillStyle = `rgba(80,80,80,${0.5 * Math.max(0, 1 - dead / 2)})`; ctx.beginPath(); ctx.arc(Math.sin(dead * 3) * 4, -40 - dead * 18, 9 + dead * 6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawArt(ctx, x, y, s, dir, col, t, fire, dead) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, dead - 0.6) * 1.5);
  ctx.save(); ctx.translate(2, -14); ctx.rotate(dead ? 0.3 : -0.45); ctx.fillStyle = dead ? '#555' : col.dark; ctx.fillRect(0, -3, 30, 6); ctx.restore(); // ほうしん
  ctx.fillStyle = dead ? '#555' : col.main; roundRect(ctx, -12, -20, 22, 10, 3); ctx.fill();
  ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(-6, -6, 7, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(8, -6, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(-6, -6, 2.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(8, -6, 2.5, 0, 7); ctx.fill();
  if (fire) { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(30, -29, 7, 0, 7); ctx.fill(); }
  ctx.restore();
  if (!dead) drawInf(ctx, x - dir * 18 * s, y, s * 0.85, dir, col, 0, false, 0);
}
function drawHeli(ctx, x, y, s, dir, col, t, fire, dead) {
  ctx.save(); ctx.translate(x, y + (dead ? dead * 120 : Math.sin(t * 3 + x) * 3)); ctx.scale(dir * s, s);
  if (dead) { ctx.rotate(dead * 2); ctx.globalAlpha = Math.max(0, 1 - dead * 1.2); }
  ctx.fillStyle = col.dark; ctx.fillRect(-36, -4, 26, 5); ctx.fillRect(-38, -12, 5, 12); // しっぽ
  ctx.fillStyle = col.main; ctx.beginPath(); ctx.ellipse(0, 0, 18, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.ellipse(9, -2, 7, 5, 0, 0, 7); ctx.fill(); // まど
  ctx.fillStyle = '#333'; ctx.fillRect(-2, -14, 3, 5);
  const r = 26 * Math.abs(Math.cos(t * 30)); ctx.fillRect(-r, -16, r * 2, 2.5); // プロペラ
  ctx.fillRect(-12, 11, 26, 2); ctx.fillRect(-8, 8, 2, 4); ctx.fillRect(7, 8, 2, 4); // あし
  if (fire) { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(20, 5, 4, 0, 7); ctx.fill(); }
  ctx.restore();
}
const DRAW = { inf: drawInf, tank: drawTank, art: drawArt, heli: drawHeli };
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
    <div class="bfoot"><button class="btn sm" id="quit">🏳️ にげる</button><button class="btn sm" id="spd">⏩ はやさ ×${battleSpeed}</button></div>`, 'is-battle');
  const st = makeStage($('#stage'), 800, 400), ctx = st.ctx;
  const B = makeBattle(opt.my, opt.en);
  B.onShot = t => BSE.shot(t); B.onBoom = b => BSE.boom(b);
  const myCol = COLORS[opt.myCol] || COLORS.red;
  let over = 0, sent = false;
  $('#spd').onclick = () => { battleSpeed = battleSpeed === 1 ? 2 : battleSpeed === 2 ? 4 : 1; $('#spd').textContent = `⏩ はやさ ×${battleSpeed}`; SE.play('select'); };
  $('#quit').onclick = () => opt.done(null);
  const count = s => B.sp.filter(a => a.s === s && a.alive).reduce((n, a) => n + Math.ceil(a.k * a.hp / a.max), 0);
  SE.play('start');
  const stop = loop((dt, T) => {
    for (let i = 0; i < battleSpeed; i++) B.step(dt);
    st.reset(); draw(T);
    $('#cL').textContent = count(0); $('#cR').textContent = count(1);
    $('#tb').style.width = Math.min(100, B.t / TMAX * 100) + '%';
    if (B.end && !sent) { over += dt; if (over > 1.3) { sent = true; opt.done({ win: B.end.win, deadL: B.dead(0), deadR: B.dead(1) }); } }
  });
  cleanup = () => { stop(); st.stop(); };
  function draw(T) {
    // そら・やま・じめん
    const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#8fd0ff'); g.addColorStop(0.45, '#d8f0ff'); g.addColorStop(0.46, '#9ccf6a'); g.addColorStop(1, '#6fae45');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 800, 400);
    ctx.fillStyle = '#7fb889'; ctx.beginPath(); ctx.moveTo(0, 185); for (let x = 0; x <= 800; x += 40) ctx.lineTo(x, 172 + Math.sin(x * 0.013) * 14 + Math.sin(x * 0.041) * 6); ctx.lineTo(800, 190); ctx.fill();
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
    if (B.end) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 150, 800, 100); ctx.font = '900 56px "M PLUS Rounded 1c",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; const tx = B.end.win ? 'かった!' : 'まけた…'; ctx.strokeText(tx, 400, 200); ctx.fillStyle = B.end.win ? '#ffd84a' : '#cfd8ff'; ctx.fillText(tx, 400, 200); }
  }
}
function drawShip(ctx, x, y, T, col) {
  ctx.save(); ctx.translate(x, y + Math.sin(T * 2 + x) * 3);
  ctx.fillStyle = col.dark; ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(38, -10); ctx.lineTo(26, 6); ctx.lineTo(-28, 6); ctx.fill();
  ctx.fillStyle = '#eee'; ctx.fillRect(-14, -22, 22, 12); ctx.fillStyle = col.main; ctx.fillRect(-4, -32, 6, 10);
  ctx.restore();
}
