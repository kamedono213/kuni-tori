// ---------- 世界地図(キャンバス)。国の 形の 中に 国旗を 入れる。自分の 国は 1つの 大きな 国旗に なり、さかいめの 線が 消える
const FLAG = {}; // c → { bmp(小さい絵), ar(横/たて), avg(平均の色), big }
function loadFlags(list) {
  return Promise.all(list.map(c => FLAG[c] ? Promise.resolve() : new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const ar = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 1.5;
      const h = 60, w = Math.round(h * ar), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      let avg = '#999'; try { const d = x.getImageData(0, 0, w, h).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } avg = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`; } catch (e) { /* 色は 灰色の まま */ }
      FLAG[c] = { bmp: cv, ar, avg, im }; res();
    };
    im.onerror = () => { FLAG[c] = { bmp: null, ar: 1.5, avg: '#aaa' }; res(); };
    im.src = flagUrl(c);
  })));
}
// 大きな 国旗(自分の 国用)
function bigFlag(c) {
  const f = FLAG[c]; if (!f || !f.im) return null;
  if (!f.big) { const h = 420, w = Math.round(h * f.ar), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(f.im, 0, 0, w, h); f.big = cv; }
  return f.big;
}
const PATHS = CT.map(c => c.d ? new Path2D(c.d) : null);
const GRAY = new Path2D(MAP_GRAY);
const TINY = 40; // これより 小さい国は 丸い しるしで 出す
// 日付変更線を またぐ国(フィジー など)は 囲みを 点の まわりに
CT.forEach(c => { if (c.bb[2] - c.bb[0] > 1500) c.bb = [c.x - 30, c.y - 20, c.x + 30, c.y + 20]; });
// 国旗を 1枚、国の 本土の 囲みを ちょうど おおうように 貼る(はみ出す 所は 切る)。
// 国の 形が 国旗より ずっと 横長・縦長の 時は、国旗の 縦横を 1.8倍まで のばして 合わせる(しまが 細く なりすぎない)
const PATS = new WeakMap();
function flagFill(ctx, img, bb, path) {
  // repeat: 囲みの 外の 島(インドネシアの ほかの 島 など)にも 色が つくように
  let pt = PATS.get(img); if (!pt) { pt = ctx.createPattern(img, 'repeat'); PATS.set(img, pt); }
  const ar = img.width / img.height, bw = Math.max(1, bb[2] - bb[0]), bh = Math.max(1, bb[3] - bb[1]);
  const e = clamp(bw / bh, ar / 1.8, ar * 1.8);
  let dw, dh; if (bw / bh > e) { dw = bw; dh = bw / e; } else { dh = bh; dw = bh * e; }
  dw *= 1.02; dh *= 1.02;
  if (pt.setTransform) { pt.setTransform(new DOMMatrix([dw / img.width, 0, 0, dh / img.height, (bb[0] + bb[2]) / 2 - dw / 2, (bb[1] + bb[3]) / 2 - dh / 2])); ctx.fillStyle = pt; ctx.fill(path); }
  else { ctx.save(); ctx.clip(path); ctx.drawImage(img, (bb[0] + bb[2]) / 2 - dw / 2, (bb[1] + bb[3]) / 2 - dh / 2, dw, dh); ctx.restore(); }
}
function coverFlag(ctx, img, ar, bb, pad = 0) {
  const bw = bb[2] - bb[0] + pad * 2, bh = bb[3] - bb[1] + pad * 2;
  let dw, dh; if (bw / bh > ar) { dw = bw; dh = bw / ar; } else { dh = bh; dw = bh * ar; }
  ctx.drawImage(img, (bb[0] + bb[2]) / 2 - dw / 2, (bb[1] + bb[3]) / 2 - dh / 2, dw, dh);
}

// box の 中に 地図を 出す。opt = { onTap(c), hi: Map(c→'land'|'sea'), sel }
function makeMap(box, opt) {
  const cv = document.createElement('canvas'); cv.className = 'mapcv'; box.appendChild(cv);
  const ctx = cv.getContext('2d'), hit = document.createElement('canvas').getContext('2d');
  let W = 0, H = 0, dpr = 1, s = 1, ox = 0, oy = 0, minS = 0.1, dirty = true, moving = 0, alive = true, raf = 0;
  const M = { hi: opt.hi || new Map(), sel: opt.sel || null, flash: null };
  let empire = null, comps = [], empKey = '';
  function buildEmpire() {
    const g = G(); if (!g) { empire = null; return; }
    const own = CT.filter(c => mine(c.c)), key = own.map(c => c.k).join(',');
    if (key === empKey) return; empKey = key;
    // かたまりごとに 国旗を 1枚。はなれた 大陸の 国が 旗の はしの 1色だけに ならない ように。大きい かたまりは 旗を くりかえして、どこを 見ても 模様が 見える ように
    empire = new Path2D(); comps = []; const left = new Set(own.map(c => c.k));
    while (left.size) {
      const k0 = left.values().next().value, q = [k0], bb = [1e9, 1e9, -1e9, -1e9], p = new Path2D(); let one = [0, 0]; left.delete(k0);
      while (q.length) { const c = CT[q.pop()]; if (PATHS[c.k]) { p.addPath(PATHS[c.k]); empire.addPath(PATHS[c.k]); } bb[0] = Math.min(bb[0], c.bb[0]); bb[1] = Math.min(bb[1], c.bb[1]); bb[2] = Math.max(bb[2], c.bb[2]); bb[3] = Math.max(bb[3], c.bb[3]); one = [Math.max(one[0], c.bb[2] - c.bb[0]), Math.max(one[1], c.bb[3] - c.bb[1])]; for (const n of c.nb) if (left.has(n)) { left.delete(n); q.push(n); } }
      // 旗 1枚の 大きさ: いちばん 大きい 国が 入る 大きさ(小さくても 120×80)を こえたら くりかえす
      const w = Math.max(120, one[0]), h = Math.max(80, one[1]), nx = Math.max(1, Math.round((bb[2] - bb[0]) / (w * 1.5))), ny = Math.max(1, Math.round((bb[3] - bb[1]) / (h * 1.5)));
      comps.push({ p, bb: [bb[0], bb[1], bb[0] + (bb[2] - bb[0]) / nx, bb[1] + (bb[3] - bb[1]) / ny] });
    }
  }
  const fit = () => {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
    const first = !W; W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    minS = Math.min(W / MAP_W, H / MAP_H) * 0.98;
    if (first) { s = minS; ox = (W - MAP_W * s) / 2; oy = (H - MAP_H * s) / 2; if (opt.focus) M.focus(opt.focus, opt.zoom || 3); }
    limit(); dirty = true;
  };
  function limit() {
    s = clamp(s, minS, minS * 14);
    const mw = MAP_W * s, mh = MAP_H * s;
    ox = mw <= W ? (W - mw) / 2 : clamp(ox, W - mw - 40, 40);
    oy = mh <= H ? (H - mh) / 2 : clamp(oy, H - mh - 40, 40);
  }
  M.focus = (c, z) => { const t = BY[c]; if (z) s = minS * z; ox = W / 2 - t.x * s; oy = H / 2 - t.y * s; limit(); dirty = true; };
  M.zoom = (f, cx = W / 2, cy = H / 2) => { const wx = (cx - ox) / s, wy = (cy - oy) / s; s *= f; limit(); ox = cx - wx * s; oy = cy - wy * s; limit(); dirty = true; };
  M.redraw = () => { empKey = ''; dirty = true; };
  M.set = (k, v) => { M[k] = v; dirty = true; };
  const tinyR = c => Math.max(9, Math.sqrt(c.area) * s * 0.7);
  function draw(T) {
    buildEmpire();
    const fast = moving > 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#5fb2e6'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    const vx0 = -ox / s, vy0 = -oy / s, vx1 = (W - ox) / s, vy1 = (H - oy) / s;
    const vis = c => c.bb[2] >= vx0 && c.bb[0] <= vx1 && c.bb[3] >= vy0 && c.bb[1] <= vy1;
    ctx.fillStyle = '#d9d6c8'; ctx.fill(GRAY);
    const lw = 1 / s;
    for (const c of CT) {
      if (!PATHS[c.k] || c.area < TINY || mine(c.c) || !vis(c)) continue;
      const own = ownerOf(c.c), f = FLAG[own];
      if (fast || !f || !f.bmp) { ctx.fillStyle = f ? f.avg : '#bbb'; ctx.fill(PATHS[c.k]); }
      else flagFill(ctx, f.bmp, c.bb, PATHS[c.k]);
    }
    ctx.lineWidth = lw * 1.2; ctx.strokeStyle = 'rgba(20,20,30,.75)'; ctx.lineJoin = 'round';
    for (const c of CT) if (PATHS[c.k] && c.area >= TINY && !mine(c.c) && vis(c)) ctx.stroke(PATHS[c.k]);
    const g = G();
    const pulse = 0.55 + 0.45 * Math.sin(T * 5), slow = 0.5 + 0.5 * Math.sin(T * 2.2);
    if (g) {
      // 自分の 国 いがいを 少し 暗く する。せめられる国だけは もういちど 明るく ぬる
      ctx.fillStyle = 'rgba(10,25,45,.38)'; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
      if (!fast) for (const [c] of M.hi) { const t = BY[c], f = FLAG[ownerOf(c)]; if (PATHS[t.k] && t.area >= TINY && vis(t) && f && f.bmp) flagFill(ctx, f.bmp, t.bb, PATHS[t.k]); }
    }
    // 自分の 国: 自分の 色の 太い ふちが ゆっくり 光る → 中を 1つの 国旗で ぬる(中の さかいめは 消える)
    if (empire && g) {
      const col = COLORS[g.color], fb = bigFlag(g.me);
      ctx.lineWidth = lw * 14; ctx.strokeStyle = `rgba(255,255,255,${0.25 + slow * 0.35})`; ctx.stroke(empire);
      ctx.lineWidth = lw * 8; ctx.strokeStyle = col.main; ctx.stroke(empire);
      if (fb && !fast) comps.forEach(o => flagFill(ctx, fb, o.bb, o.p)); else { ctx.fillStyle = FLAG[g.me] ? FLAG[g.me].avg : col.main; ctx.fill(empire); }
      ctx.fillStyle = `rgba(255,255,255,${0.06 + slow * 0.08})`; ctx.fill(empire);
    }
    // せめられる国: 黄色い 点線の ふち(うごく)
    ctx.lineWidth = lw * 3; ctx.strokeStyle = `rgba(255,222,40,${0.6 + pulse * 0.4})`;
    ctx.setLineDash([lw * 6, lw * 4]); ctx.lineDashOffset = -T * 14 * lw;
    for (const [c] of M.hi) { const t = BY[c]; if (PATHS[t.k] && t.area >= TINY && vis(t)) ctx.stroke(PATHS[t.k]); }
    ctx.setLineDash([]);
    if (M.sel && PATHS[BY[M.sel].k] && BY[M.sel].area >= TINY) { ctx.lineWidth = lw * 4; ctx.strokeStyle = '#fff'; ctx.stroke(PATHS[BY[M.sel].k]); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = '#000'; ctx.stroke(PATHS[BY[M.sel].k]); }
    // 小さい国: 丸い しるし(画面の 上で いつも 押せる 大きさ)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const c of CT) {
      if (c.area >= TINY) continue;
      const x = ox + c.x * s, y = oy + c.y * s, r = tinyR(c);
      if (x < -r || y < -r || x > W + r || y > H + r) continue;
      const own = ownerOf(c.c), f = FLAG[own];
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
      if (f && f.bmp) ctx.drawImage(f.bmp, x - r * f.ar, y - r, r * 2 * f.ar, r * 2); else { ctx.fillStyle = '#bbb'; ctx.fill(); }
      ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      const isSel = M.sel === c.c, isHi = M.hi.has(c.c), isMine = g && mine(c.c);
      if (isMine && !isSel) { ctx.lineWidth = 7; ctx.strokeStyle = `rgba(255,255,255,${0.3 + slow * 0.4})`; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); }
      ctx.lineWidth = isSel ? 4 : isMine ? 4 : isHi ? 3 : 1.5;
      ctx.strokeStyle = isSel ? '#fff' : isMine ? COLORS[g.color].main : isHi ? `rgba(255,222,40,${0.4 + pulse * 0.6})` : '#333'; ctx.stroke();
    }
    // とった ばかりの 国: キラキラ
    // 天気の マーク(ふぶき・台風 など)
    const gw = G() && G().wx; if (gw && !fast) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (const c in gw) { const t = BY[c]; if (!t || !wxOf(c) || !vis(t)) continue; const x = ox + t.x * s, y = oy + t.y * s - 14; ctx.fillStyle = '#ffffffcc'; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.fillText(WX[gw[c].k].icon, x, y + 1); } ctx.textBaseline = 'alphabetic'; }
    if (M.flash) { const f = M.flash, p = (T - f.t0); if (p > 2.2) M.flash = null; else { const t = BY[f.c], x = ox + t.x * s, y = oy + t.y * s; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + p * 2, d = 14 + p * 40; ctx.fillStyle = `rgba(255,230,80,${1 - p / 2.2})`; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✦', x + Math.cos(a) * d, y + Math.sin(a) * d); } } }
  }
  const tick = t => { if (!alive) return; const T = t / 1000; if (moving > 0) moving--; if (dirty || M.hi.size || M.flash || moving || G()) { draw(T); dirty = false; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  // さわる: 1本指で うごかす、2本指で 大きく、タップで 国を えらぶ
  const P = new Map(); let down = null, pinch = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; else { down && (down.moved = true); const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; } });
  cv.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return;
    const r = cv.getBoundingClientRect();
    if (P.size === 1) { const dx = e.clientX - p.x, dy = e.clientY - p.y; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true; if (down && down.moved) { ox += dx; oy += dy; limit(); dirty = true; moving = 8; } }
    p.x = e.clientX; p.y = e.clientY;
    if (P.size === 2 && pinch) { const [a, b] = [...P.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); M.zoom(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch.d = d; moving = 8; }
  });
  const up = e => {
    if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (P.size < 2) pinch = null;
    if (P.size === 0 && down && !down.moved && performance.now() - down.t < 600) { const r = cv.getBoundingClientRect(); const c = pick(e.clientX - r.left, e.clientY - r.top); if (c && opt.onTap) opt.onTap(c); }
    if (P.size === 0) { down = null; moving = 2; dirty = true; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); M.zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); moving = 6; }, { passive: false });
  function pick(sx, sy) {
    let best = null, bd = Infinity;
    for (const c of CT) if (c.area < TINY) { const d = Math.hypot(ox + c.x * s - sx, oy + c.y * s - sy), r = tinyR(c) + 12; if (d < r && d < bd) { bd = d; best = c; } }
    if (best) return best.c;
    const wx = (sx - ox) / s, wy = (sy - oy) / s;
    const cand = CT.filter(c => PATHS[c.k] && c.area >= TINY && wx >= c.bb[0] - 1 && wx <= c.bb[2] + 1 && wy >= c.bb[1] - 1 && wy <= c.bb[3] + 1).sort((a, b) => a.area - b.area);
    for (const c of cand) if (hit.isPointInPath(PATHS[c.k], wx, wy)) return c.c;
    return null;
  }
  const ro = new ResizeObserver(fit); ro.observe(box); fit();
  M.stop = () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); };
  M.flashAt = c => { M.flash = { c, t0: performance.now() / 1000 }; };
  return M;
}
