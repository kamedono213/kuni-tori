// 「街とり」の 戦場を 作る: 国ごとの 形(大きく)・街(本当の 都市)・街と街の 道 を src/citydata.js に 書き出す。
// もと: Natural Earth 1:10m admin_0_countries と populated_places(どちらも パブリックドメイン)。tools/raw/ に おく(git には 入れない)
// 実行: node tools/build-cities.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const d3 = require(path.join(ROOT, '../ChiriPuzzle/node_modules/d3-geo'));
const raw = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'raw', f + '.geojson'), 'utf8')).features;
const CTRY = raw('ne_10m_admin_0_countries'), PLACE = raw('ne_10m_populated_places');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/mapdata.js'), 'utf8').replace(/^const /gm, 'var '), ctx);
const READ = JSON.parse(fs.readFileSync(path.join(__dirname, 'city-readings.json'), 'utf8'));
const MERGE = { Somaliland: 'SO', 'Northern Cyprus': 'CY' };
const EXCLUDE = { jp: p => p[1] < 30, ma: p => p[1] < 27.6, us: p => p[0] < -126 || p[1] < 24, no: p => p[1] > 72, ec: p => p[0] < -85, pt: p => p[0] < -12, es: p => p[1] < 35.5, cl: p => p[0] < -78, za: p => p[1] < -40, in: p => p[0] > 91.5 && p[1] < 15 };
const CAPNAME = { ki: 'タラワ',  nr: 'ヤレン', nu: 'アロフィ', xk: 'プリシュティナ' };
const iso = f => MERGE[f.properties.ADMIN] || (f.properties.ISO_A2_EH !== '-99' ? f.properties.ISO_A2_EH : f.properties.ADM0_A3 === 'KOS' ? 'XK' : '');
const ringsOf = g => g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map(p => p[0]);
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const bbOf = r => r.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
const inRing = (p, r) => { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) s = !s; return s; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
const uni = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
// 線を かんたんに(Visvalingam)
function simplify(r, lim) {
  r = r.slice(); const tri = i => { const a = r[(i - 1 + r.length) % r.length], b = r[i], c = r[(i + 1) % r.length]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; };
  let A = r.map((_, i) => tri(i));
  while (r.length > 5) { let m = 0; for (let i = 1; i < A.length; i++) if (A[i] < A[m]) m = i; if (A[m] > lim) break; r.splice(m, 1); A.splice(m, 1); const n = r.length; A[(m - 1 + n) % n] = Math.max(A[(m - 1 + n) % n], tri((m - 1 + n) % n)); A[m % n] = Math.max(A[m % n], tri(m % n)); }
  return r;
}
const FIT = [[363, 390], [480, 285]], STRETCH = 1.4; // 小さい スマホの 縦・横の 戦場の 広さ
const scales = (w, h) => FIT.map(([W, H]) => { const s = Math.min((W - 50) / w, (H - 56) / h); return [Math.min((W - 50) / w, s * STRETCH), Math.min((H - 56) / h, s * STRETCH)]; });
const REN = { 'ヌル-スルタン': 'アスタナ', 'キエフ': 'キーウ', 'くまか': 'クマカ', '噶尔': 'ガル', '聖アン湾': 'セントアンズベイ', 'タラワ島': 'タラワ', 'マルガリータ島': 'マルガリータ', 'ウラン-ウル': 'ウランウル', 'ブリュッセル＝ヴィル': 'ブリュッセル', 'テーサバーンナコーン・プーケット': 'プーケット', 'ワシントンD.C.': 'ワシントン', '光州': '光州', 'セコンディ・タコラディ': 'タコラディ' };
const strip0 = s => s.replace(/\s*[(（].*$/, '').replace(/^(.{2,}?)(特別市|広域市|直轄市|都|市|郡|州|島|県)$/, '$1');
const strip = s => { const t = REN[s] || strip0(s); return REN[t] || t; };
const out = {}, kanji = new Set(); const rep = [];
for (const row of ctx.COUNTRIES) {
  const c = row[0], C = c.toUpperCase(), tier = row[10], rank = row[11];
  const feats = CTRY.filter(f => iso(f) === C); let rings = feats.flatMap(f => ringsOf(f.geometry));
  if (!rings.length) { console.error('形なし', c); continue; }
  const a3 = feats.map(f => f.properties.ADM0_A3);
  let cities = PLACE.filter(f => f.properties.ISO_A2 === C || a3.includes(f.properties.ADM0_A3)).map(f => ({ ll: f.geometry.coordinates, n: strip(f.properties.NAME_JA || ''), pop: Math.max(f.properties.POP_MAX, 500), cap: f.properties.ADM0CAP === 1 })).filter(p => p.n);
  if (c === 'ma') rings = rings.map(r => r.map(p => [p[0], Math.max(27.667, p[1])])); // 西サハラは 入れない(世界地図と 同じ)
  cities = cities.filter(p => !cities.some(q => q !== p && q.n === p.n && q.pop > p.pop)); // 同じ 名前の 街は 大きい ほうだけ(ブラジルの ナタール など、別の 町に 同じ 日本語名が ついている)
  if (EXCLUDE[c]) { rings = rings.filter(r => !EXCLUDE[c](r[0])); cities = cities.filter(p => !EXCLUDE[c](p.ll)); }
  { const x = rings.flat().map(p => p[0]); if (Math.max(...x.slice(0, 1e5)) > 170 && rings.some(r => r[0][0] < -150)) { const f = p => p[0] < 0 ? [p[0] + 360, p[1]] : p; rings = rings.map(r => r.map(f)); cities.forEach(p => { p.ll = f(p.ll); }); } } // 日付変更線を またぐ 国(ロシア・フィジー など)
  let cap = cities.filter(p => p.cap).sort((a, b) => b.pop - a.pop)[0] || cities.slice().sort((a, b) => b.pop - a.pop)[0] || null;
  // 投影(まん中から 見た 正積の 図)。2回: まず 全体 → 使う 島だけで もういちど
  const big0 = rings.slice().sort((a, b) => area(b) - area(a))[0];
  const proj = (rs) => { const b = bbOf(rs.flat()); return d3.geoAzimuthalEqualArea().scale(10000).translate([0, 0]).precision(0).rotate([-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2]); };
  let P = proj([big0]), R = rings.map(r => ({ r, q: r.map(p => P(p)) })).map(o => ({ ...o, a: area(o.q), bb: bbOf(o.q) })).sort((a, b) => b.a - a.a);
  const total = R.reduce((s, o) => s + o.a, 0);
  let start = R[0]; if (cap) { const cp = P(cap.ll), near = R.slice().sort((a, b) => gap(a.bb, [...cp, ...cp]) - gap(b.bb, [...cp, ...cp]) || a.a - b.a)[0]; const has = R.find(o => inRing(cp, o.q)) || near; if (R[0].a / has.a < (row[6] < 40 ? 1e4 : 20)) start = has; }
  const use = new Set([start]); let bb = start.bb;
  for (let ch = true; ch;) { ch = false; for (const o of R) if (!use.has(o)) { const g = gap(bb, o.bb) / Math.hypot(bb[2] - bb[0], bb[3] - bb[1]); if ((o.a > total * 0.002 && g < 0.28) || (o.a > total * 0.05 && g < 1.5)) { use.add(o); bb = uni(bb, o.bb); ch = true; } } }
  P = proj([...use].map(o => o.r)); let Q = [...use].map(o => o.r.map(p => P(p)));
  let B = bbOf(Q.flat()); const k = 1000 / Math.max(B[2] - B[0], B[3] - B[1]); const T = p => [(p[0] - B[0]) * k, (p[1] - B[1]) * k];
  Q = Q.map(r => r.map(T)).sort((a, b) => area(b) - area(a)); const w = (B[2] - B[0]) * k, h = (B[3] - B[1]) * k;
  const SC = scales(w, h); const sdist = (a, b) => Math.min(...SC.map((s, i) => Math.hypot((a[0] - b[0]) * s[0], (a[1] - b[1]) * s[1]) * (i ? 1.25 : 1)));
  const landAt = p => Q.some(r => inRing(p, r));
  const coastD = p => { let m = 1e9; for (const r of Q) for (let i = 0; i < r.length; i += 2) m = Math.min(m, dist(p, r[i])); return m; };
  cities.forEach(p => { p.p = T(P(p.ll)); }); cities = cities.filter(p => landAt(p.p) || coastD(p.p) < 25);
  if (cap && !cities.includes(cap)) { if (!cap.p || cap.p.some(v => !isFinite(v))) cap = null; else cap = cities.slice().sort((a, b) => b.pop - a.pop)[0] || null; }
  const want = tier === 3 ? 10 : tier === 2 ? 8 : 4 + Math.round(rank * 3);
  // 首都 → いちばん はなれた 大きい 街 を じゅんに
  const pts = []; const sz = p => p.pop >= 1.5e6 ? 3 : p.pop >= 3e5 ? 2 : 1;
  const center = [w / 2, h / 2]; if (Q.length && !landAt(center)) { const r = Q[0]; center[0] = r.reduce((s, q) => s + q[0], 0) / r.length; center[1] = r.reduce((s, q) => s + q[1], 0) / r.length; }
  if (cap) pts.push({ p: cap.p, n: CAPNAME[c] || cap.n, s: 3 }); else pts.push({ p: center.slice(), n: CAPNAME[c] || 'しゅと', s: 3 });
  const grid = []; for (let x = 20; x < w; x += 22) for (let y = 20; y < h; y += 22) if (landAt([x, y])) grid.push([x, y]);
  const minD = p => Math.min(...pts.map(q => sdist(p, q.p)));
  const inside = p => p[0] > -5 && p[1] > -5 && p[0] < w + 5 && p[1] < h + 5;
  const nm = (p, kinds) => kinds[0]; // 名前は みじかく(みなと・とりで・しま)
  for (const lim of [58, 50, 44]) {
    while (pts.length < want) {
      const cand = cities.filter(p => inside(p.p) && minD(p.p) >= lim).map(p => ({ p, v: Math.min(minD(p.p), 105) * Math.pow(p.pop, 0.17) })).sort((a, b) => b.v - a.v)[0];
      if (!cand) break; pts.push({ p: cand.p.p, n: cand.p.n, s: sz(cand.p) });
    }
    if (lim === 58) { // 都市が 足りない 国: 陸の 上の あいて いる 所に とりで・みなと
      while (pts.length < want) { const g = grid.map(p => ({ p, v: minD(p) - Math.max(0, 30 - coastD(p)) })).filter(o => minD(o.p) >= lim).sort((a, b) => b.v - a.v)[0]; if (!g) break; pts.push({ p: g.p, n: nm(g.p, coastD(g.p) < 70 && row[7] ? ['みなと', 'とうだい', 'はま'] : ['とりで', 'みはりだい', 'むら']), s: 1 }); }
    }
    if (pts.length >= Math.min(want, 4)) break;
  }
  // それでも 4つに ならない(ほそい 島国): 海の 上に「しま」
  for (let t = 0; pts.length < 4 && t < 4; t++) { const g = []; for (let x = 0; x <= w; x += 40) for (let y = 0; y <= h; y += 40) g.push([x, y]); const s = g.filter(p => minD(p) >= 60).sort((a, b) => coastD(a) - coastD(b))[0]; if (!s) break; pts.push({ p: s, n: nm(s, ['しま', 'こじま', 'はなれじま']), s: 1 }); }
  // 陸が ほとんど 見えない 街は 島の かたまりを 足す(b=1)
  const landShare = p => { let n = 0, t = 0; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i / 40) * 75; t++; if (landAt([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r])) n++; } return n / t; };
  pts.forEach(q => { q.b = landShare(q.p) < 0.18 ? 1 : 0; });
  // 道: ガブリエルグラフ(2つの 街を 直径に する 円の 中に ほかの 街が ない)→ かならず ぜんぶ つながり、線が 交わらない
  const e = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const m = [(pts[i].p[0] + pts[j].p[0]) / 2, (pts[i].p[1] + pts[j].p[1]) / 2], r = dist(pts[i].p, pts[j].p) / 2; if (pts.some((q, k2) => k2 !== i && k2 !== j && dist(q.p, m) < r * 0.98)) continue; let sea = 0; for (let t = 1; t < 20; t++) if (!landAt([pts[i].p[0] + (pts[j].p[0] - pts[i].p[0]) * t / 20, pts[i].p[1] + (pts[j].p[1] - pts[i].p[1]) * t / 20])) sea++; e.push([i, j, sea > 7 ? 1 : 0]); }
  const lim = 14; const d = Q.filter((r, i) => i === 0 || area(r) > 25).map(r => simplify(r, lim)).map(r => 'M' + r.map(q => Math.round(q[0]) + ' ' + Math.round(q[1])).join('L') + 'Z').join('');
  pts.forEach(q => { if (/[一-鿿]/.test(q.n)) kanji.add(q.n); });
  out[c] = [Math.round(w), Math.round(h), d, pts.map(q => { const a = [Math.round(q.p[0]), Math.round(q.p[1]), q.n, q.s, q.b]; if (READ[q.n]) a.push(READ[q.n]); return a; }), e];
  let ms = 1e9; pts.forEach((a, i) => pts.forEach((b, j) => { if (i < j) ms = Math.min(ms, ...SC.map(s => Math.hypot((a.p[0] - b.p[0]) * s[0], (a.p[1] - b.p[1]) * s[1]))); }));
  rep.push({ c, n: row[1], k: pts.length, want, ms: Math.round(ms), e: e.length, nd: d.length, names: pts.map(q => q.n).join(' ') });
}
fs.writeFileSync(path.join(ROOT, 'src/citydata.js'), '// 自動生成(tools/build-cities.js)。Natural Earth 1:10m(パブリックドメイン)。手で編集しない。\n// 国コード: [幅, 高さ, 形(path), 街[[x, y, 名前, 大きさ1〜3, 島を足す, よみ]](0番=首都), 道[[街, 街, 海の道]]]\nconst CITY = ' + JSON.stringify(out) + ';\n');
console.log('国', rep.length, 'バイト', fs.statSync(path.join(ROOT, 'src/citydata.js')).size);
console.log('街の数', [3, 4, 5, 6, 7, 8, 9, 10].map(n => n + ':' + rep.filter(r => r.k === n).length).join(' '), '3未満', rep.filter(r => r.k < 3).map(r => r.n));
console.log('せまい', rep.filter(r => r.ms < 44).map(r => r.n + r.ms).join(' '));
const miss = [...kanji].filter(n => !READ[n]); if (miss.length) console.log('よみが ない:', miss.join(' '));
if (process.env.V) rep.forEach(r => console.log(r.c, r.n, r.k + '/' + r.want, r.ms, r.names));
