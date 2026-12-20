// 世界地図のデータを作る: Natural Earth 1:50m(world-atlas の countries-50m.json、パブリックドメイン)から
// 国の形(投影ずみ・かんたんにした線)、となりの国、海に面しているか、船で行ける国 を src/mapdata.js に書き出す。
// 国の名前・地域は 国旗検定(KokkiKentei)の countries-master.js(197か国)。
// 実行: node tools/build-map.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const NM = path.join(ROOT, '../ChiriPuzzle/node_modules');
const d3 = require(NM + '/d3-geo');
const topojson = require(NM + '/topojson-client');
const simp = require(NM + '/topojson-simplify');
const topo = JSON.parse(fs.readFileSync(path.join(ROOT, '../ChiriPuzzle/research/raw/countries-50m.json'), 'utf8'));
const MASTER = require(path.join(ROOT, '../KokkiKentei/data/countries-master.js'));

// 大国(強い国)。3=とても強い、2=強い。そのほかは 広さで決める
const TIER = { us: 3, cn: 3, ru: 3, in: 2, jp: 2, de: 2, gb: 2, fr: 2, br: 2, it: 2, ca: 2, kr: 2, au: 2, es: 2, mx: 2, id: 2, sa: 2, tr: 2, ir: 2, eg: 2, za: 2, ar: 2, ng: 2, pk: 2, il: 2, kp: 2 };
// 地図に形がない国(小さすぎる島)。[経度, 緯度]
const EXTRA = { tv: [179.2, -8.52] };
// 地図の上で ほかの国に まとめる地域(となりの国のつながりを 切らないため)
const MERGE = { Somaliland: 'so', 'N. Cyprus': 'cy', 'Siachen Glacier': 'in', Kosovo: 'xk' };

const W = 2000;
const pre = simp.presimplify(topo);
const st = simp.simplify(pre, simp.quantile(pre, 0.35));
const geoms = st.objects.countries.geometries.filter(g => g.properties.name !== 'Antarctica');
const fc = topojson.feature(st, { type: 'GeometryCollection', geometries: geoms });
const proj = d3.geoNaturalEarth1().fitWidth(W, fc);
const H = Math.ceil(d3.geoPath(proj).bounds(fc)[1][1]) + 4;
const gp = d3.geoPath(proj).digits(1);

const byNum = {}; MASTER.forEach((m, i) => { if (m[1]) byNum[m[1]] = i; });
const kosovo = MASTER.findIndex(m => m[0] === 'xk');
// geoms の i → 国の番号(-1 = ゲームに出ない地域)
const owner = geoms.map(g => {
  if (g.id && byNum[g.id] !== undefined) return byNum[g.id];
  const mg = MERGE[g.properties.name];
  if (mg) return mg === 'xk' ? kosovo : MASTER.findIndex(m => m[0] === mg);
  return -1;
});

// 海に面しているか: ほかの形と共有していない線(arc)を持つ
const arcUse = new Map();
const arcsOf = g => { const out = []; const walk = a => Array.isArray(a) ? a.forEach(walk) : out.push(a < 0 ? ~a : a); walk(g.arcs || []); return out; };
geoms.forEach((g, i) => new Set(arcsOf(g)).forEach(a => { if (!arcUse.has(a)) arcUse.set(a, new Set()); arcUse.get(a).add(i); }));
const nbs = topojson.neighbors(geoms);

const C = MASTER.map((m, i) => ({ i, c: m[0], n: m[2], r: m[5], parts: [], nb: new Set(), coast: false }));
geoms.forEach((g, gi) => {
  const k = owner[gi]; if (k < 0) return;
  C[k].parts.push(gi);
  if (arcsOf(g).some(a => arcUse.get(a).size === 1)) C[k].coast = true;
  nbs[gi].forEach(o => { const k2 = owner[o]; if (k2 >= 0 && k2 !== k) C[k].nb.add(k2); });
});

const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const out = [];
for (const c of C) {
  let d = '', pts = [], area = 0, best = null, bb = [1e9, 1e9, -1e9, -1e9]; const rings = [];
  for (const gi of c.parts) {
    const f = topojson.feature(st, geoms[gi]);
    const pg = d3.geoProject ? null : null; // (使わない)
    d += gp(f) || '';
    const pf = { type: 'Feature', geometry: projectGeom(f.geometry) };
    for (const p of polysOf(pf.geometry)) {
      if (!p[0].length) continue; const xs = p[0].map(q => q[0]); if (Math.max(...xs) - Math.min(...xs) > W / 2) continue; // 日付変更線をまたぐ輪は はぶく
      const a = ringArea(p[0]); area += a;
      const rb = [1e9, 1e9, -1e9, -1e9]; p[0].forEach((q, j) => { if (j % 3 === 0) pts.push(q); rb[0] = Math.min(rb[0], q[0]); rb[1] = Math.min(rb[1], q[1]); rb[2] = Math.max(rb[2], q[0]); rb[3] = Math.max(rb[3], q[1]); }); rings.push({ a, rb });
      if (!best || a > best.a) best = { a, ring: p[0] };
    }
  }
  if (!c.parts.length) { // 形がない国: 点だけ
    const ll = EXTRA[c.c]; if (!ll) { console.error('形も点もない', c.c, c.n); continue; }
    const [x, y] = proj(ll); c.x = x; c.y = y; c.d = ''; c.bb = [x, y, x, y]; c.area = 0; c.pts = [[x, y]];
  } else {
    // 番号を置く点: いちばん大きい島の 重心(はみ出す時は その島の点の平均に近い 内側の点)
    const ring = best.ring; let sx = 0, sy = 0; ring.forEach(q => { sx += q[0]; sy += q[1]; });
    let cx = sx / ring.length, cy = sy / ring.length;
    if (!inRing([cx, cy], ring)) { let bd = Infinity; ring.forEach((q, j) => { const r2 = ring[(j + Math.floor(ring.length / 2)) % ring.length]; const m = [(q[0] + r2[0]) / 2, (q[1] + r2[1]) / 2]; if (inRing(m, ring)) { const dd = Math.hypot(m[0] - cx, m[1] - cy); if (dd < bd) { bd = dd; cx = m[0]; cy = m[1]; } } }); }
    // 国旗を 入れる 囲み: 本土(いちばん大きい島)と その近くの 大きめの 島だけ(フランス領ギアナ などは 入れない)
    rings.sort((u, v) => v.a - u.a); const m = rings[0].rb, pad = Math.max(m[2] - m[0], m[3] - m[1]) * 0.3;
    for (const r of rings) if (r === rings[0] || (r.a > rings[0].a * 0.08 && r.rb[0] > m[0] - pad && r.rb[2] < m[2] + pad && r.rb[1] > m[1] - pad && r.rb[3] < m[3] + pad)) bb = [Math.min(bb[0], r.rb[0]), Math.min(bb[1], r.rb[1]), Math.max(bb[2], r.rb[2]), Math.max(bb[3], r.rb[3])];
    c.x = cx; c.y = cy; c.d = d; c.bb = bb; c.area = area; c.pts = pts.length ? pts : [[cx, cy]];
  }
  out.push(c);
}
// d3 で 投影・切りとり(日付変更線)した あとの 輪を 集める
function projectGeom(g) {
  const rings = []; let cur = null;
  const ctx = { moveTo(x, y) { cur = [[x, y]]; rings.push(cur); }, lineTo(x, y) { cur.push([x, y]); }, closePath() {}, arc() {}, beginPath() {} };
  d3.geoPath(proj, ctx)({ type: 'Feature', geometry: g });
  return { type: 'MultiPolygon', coordinates: rings.filter(r => r.length > 2).map(r => [r]) };
}
function projectGeomOld(g) {
  const pr = r => r.map(p => proj(p)).filter(Boolean);
  if (g.type === 'Polygon') return { type: 'Polygon', coordinates: g.coordinates.map(pr) };
  if (g.type === 'MultiPolygon') return { type: 'MultiPolygon', coordinates: g.coordinates.map(p => p.map(pr)) };
  return g;
}
function inRing(pt, r) { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
// 世界は横につながっている(日付変更線をまたぐ): 横は 左右を つないで はかる
const dist2 = (a, b) => { let dx = Math.abs(a[0] - b[0]); dx = Math.min(dx, W - dx); return dx * dx + (a[1] - b[1]) ** 2; };
function minDist(a, b) { let m = Infinity; for (const p of a.pts) for (const q of b.pts) { const d = dist2(p, q); if (d < m) m = d; } return Math.sqrt(m); }
// 船: 海に面した国どうしで、近い国(約1,200km 以内)と、ほかの地域の いちばん近い国 2つ(約6,000km 以内)
const coast = out.filter(c => c.coast || !c.parts.length);
const D = new Map(); const key = (a, b) => a.i < b.i ? a.i + ',' + b.i : b.i + ',' + a.i;
for (const a of coast) for (const b of coast) if (a.i < b.i) D.set(key(a, b), minDist(a, b));
const sea = new Map(out.map(c => [c.i, new Set()]));
const link = (a, b) => { if (a.nb.has(b.i)) return; sea.get(a.i).add(b.i); sea.get(b.i).add(a.i); };
for (const a of coast) {
  const others = coast.filter(b => b !== a).map(b => ({ b, d: D.get(key(a, b)) })).sort((x, y) => x.d - y.d);
  others.filter(o => o.d < 60).forEach(o => link(a, o.b));
  if (!a.nb.size && !sea.get(a.i).size) link(a, others[0].b); // ぽつんとした島も 1つは つなぐ
  others.filter(o => o.b.r !== a.r && o.d < 300).slice(0, 2).forEach(o => link(a, o.b));
}
// ぜんぶ つながっているか(つながっていない かたまりは いちばん近い海の国どうしを つなぐ)
for (;;) {
  const seen = new Set([out[0].i]), q = [out[0].i];
  const byI = new Map(out.map(c => [c.i, c]));
  while (q.length) { const k = q.pop(); for (const n of [...byI.get(k).nb, ...sea.get(k)]) if (!seen.has(n) && byI.has(n)) { seen.add(n); q.push(n); } }
  if (seen.size === out.length) break;
  let best = null;
  for (const a of coast) if (seen.has(a.i)) for (const b of coast) if (!seen.has(b.i)) { const d = D.get(key(a, b)); if (!best || d < best.d) best = { a, b, d }; }
  if (!best) { console.error('つながらない国がある', out.filter(c => !seen.has(c.i)).map(c => c.n)); break; }
  console.log('つなぐ', best.a.n, best.b.n); link(best.a, best.b);
}

// 強さのもと: 広さの順位(0〜1)と 大国
const ranked = out.slice().sort((a, b) => a.area - b.area); ranked.forEach((c, k) => { c.rank = k / (ranked.length - 1); });
const idx = new Map(out.map((c, k) => [c.i, k]));
const rows = out.map(c => [c.c, c.n, c.r, c.d, Math.round(c.x), Math.round(c.y), Math.round(c.area), c.coast ? 1 : 0,
  [...c.nb].map(n => idx.get(n)).filter(n => n !== undefined), [...sea.get(c.i)].map(n => idx.get(n)).filter(n => n !== undefined), TIER[c.c] || 1, +c.rank.toFixed(3), c.bb.map(Math.round)]);
// ゲームに出ない地域(グリーンランド・西サハラ など)は 灰色の陸地として 描くだけ
const gray = geoms.map((g, gi) => owner[gi] < 0 ? gp(topojson.feature(st, g)) : '').filter(Boolean).join('');
const js = `// 自動生成(tools/build-map.js)。地図: Natural Earth 1:50m(パブリックドメイン)。手で編集しない。
// [国コード, 名前, 地域, 形(SVGのpath), 点x, 点y, 広さ, 海に面する, となり[], 船[], 大国(1〜3), 広さの順位(0〜1), 囲み[x0,y0,x1,y1]]
const MAP_W = ${W}, MAP_H = ${H};
const MAP_GRAY = ${JSON.stringify(gray)};
const COUNTRIES = ${JSON.stringify(rows)};
`;
fs.writeFileSync(path.join(ROOT, 'src/mapdata.js'), js);
console.log('国', rows.length, 'サイズ', W, H, 'バイト', js.length, '海の国', coast.length, '船の道', [...sea.values()].reduce((s, v) => s + v.size, 0) / 2);
const tiny = rows.filter(r => r[6] < 40).map(r => r[1]); console.log('小さい国', tiny.length, tiny.join(' '));
