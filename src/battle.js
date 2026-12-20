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
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function loop(fn) {
  let id = 0, last = performance.now(), alive = true;
  const step = t => { if (!alive) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t / 1000); if (alive) id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  return () => { alive = false; cancelAnimationFrame(id); };
}

