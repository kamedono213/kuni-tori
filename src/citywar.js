// ---------- バトル「街とり」の ルール(画面なし。tools/warsim.js でも 同じ ものを 使う)
// 国の 形の 中の 街を、街から 街へ 兵を 送って とりあう。持ち主 own: 0=だれの でもない 1=自分 2=てき
const WAR = { TMAX: 90, RUSH: 50, GROW: [0, 0.7, 0.95, 1.2], CAPG: 0.3, FULL: [0, 36, 44, 52], TANK: 1.6, ART: 0.5, ARTMIN: 6, FORT: 1.3, GUN: 0.6, FAC: 1.8, AIR: 0.6, AIRG: 0.8, MIS: 0.35, MISMIN: 12, MISWAIT: 4, MEDIC: 7, SUP: 1.8, SUPT: 10, ENG: 1, HORSE: 2, CARD0: 15, CARDT: 14 };
// 特別な 街: 国ごとに いつも 同じ 所。自分と てきの 間に おく
const SPOT = {
  fac: { icon: '🏭', name: '工場', say: '兵が はやく ふえる', col: '#ff9a3c' },
  fort: { icon: '🛡️', name: 'とりで', say: 'となりの てきを うつ', col: '#8fa3b8' },
  air: { icon: '✈️', name: '空港', say: 'どの 街へも とんで いける', col: '#45c3ea' },
};
function spotsOf(c) { // かえす [[街の 番号, 種類]…]。街 4つの 国は 0〜1、5・6は 1、7から 2
  const N = CITY[c][3], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), far = N.slice(1).sort((a, b) => d(b, N[0]) - d(a, N[0]))[0], h = c.charCodeAt(0) * 7 + c.charCodeAt(1) * 3;
  const k = N.length <= 4 ? h % 2 : N.length <= 6 ? 1 : 2, big = BY[c].tier >= 2, deg = i => CITY[c][4].filter(e => e[0] === i || e[1] === i).length;
  const near = big ? N.slice(1).filter(a => a !== far).sort((a, b) => d(a, N[0]) - d(b, N[0]))[0] : null; // 大国が 始めから もつ 街は のぞく
  const L = N.map((a, i) => ({ a, i })).filter(o => o.i && o.a !== far && o.a !== near).sort((p, q) => Math.abs(d(p.a, far) - d(p.a, N[0]) + 12) - Math.abs(d(q.a, far) - d(q.a, N[0]) + 12) - (deg(p.i) - deg(q.i)) * 6).slice(0, k);
  const kinds = N.length >= 6 ? ['fac', 'air', 'fort'] : ['fac', 'fort']; return L.map((o, j) => [o.i, kinds[(h + j) % kinds.length]]);
}
// てきの 性格: 首都が 戦場の まん中か はしか だけで きめる(国の イメージとは 関係なし)
const PERS = {
  rush: { icon: '🔥', name: 'どんどん せめる', tip: '首都は 手うす。まもって はんげき' },
  keep: { icon: '🐢', name: '首都に こもる', tip: '首都は 兵が 多い。街を ふやして おしきろう' },
  sly: { icon: '👀', name: '手うすな 街を ねらう', tip: '街を からに すると ねらわれる' },
};
function persOf(c) {
  const N = CITY[c][3], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let s = 0, k = 0, t = 0;
  N.forEach((a, i) => N.forEach((b, j) => { if (i < j) { s += d(a, b); k++; } if (!i && j) t += d(a, b); }));
  const r = t / (N.length - 1) / (s / k); return r < 0.82 ? 'rush' : r > 0.95 ? 'keep' : 'sly';
}
// 天気の ききめ(てきも 味方も 同じ)。land・sea=進む 時間の 倍率 / fly=とべない / no=つかえない 札 / gun=とりでが うてない / grow=ふえかた / hide=となりの 街しか 数字が 見えない
const WXFX = {
  snow: { land: 1.6 }, sand: { no: ['art', 'missile'], gun: true }, rain: { no: ['tank', 'horse'] }, storm: { sea: 2.2, fly: true, no: ['heli'] }, heat: { grow: 0.5 }, fog: { hide: true }, squall: { fly: true, no: ['heli'] },
};
// 大国戦(opt.boss 1=大国 2=超大国): 首都を とると のこりの 兵が 第2の首都へ うつる(1回)。てきも 予告してから 札を つかう
const BOSS = { move: [0, 7, 16], first: 20, every: [0, 17, 13], max: [0, 2, 4], warn: 1.5 };
// opt = { c: 戦場の 国, adv: 自分の 始めの 兵の 倍率(0.85〜1.25), lvl: てきの かしこさ 0〜3, more: てきが 始めから もつ 街の 数, defend: 自分の 首都を まもる, defMul, rnd }
function makeWar(opt) {
  const rnd = opt.rnd || Math.random, D = CITY[opt.c], foe = opt.defend ? 1 : 2, atk = 3 - foe; // foe = 首都を もっている 側
  const N = D[3].map((a, i) => ({ i, x: a[0], y: a[1], n: a[2], s: a[3], b: a[4], rd: a[5] || '', own: 0, t: 0, cap: i === 0, base: false, sp: '', fort: false, nb: [], sg: [], hit: 0 }));
  const E = D[4].map(e => ({ a: e[0], b: e[1], sea: e[2], len: Math.hypot(N[e[0]].x - N[e[1]].x, N[e[0]].y - N[e[1]].y) }));
  E.forEach(e => { N[e.a].nb.push(e.b); N[e.b].nb.push(e.a); });
  const avg = E.reduce((s, e) => s + e.len, 0) / E.length, d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const far = N.slice(1).sort((a, b) => d2(b, N[0]) - d2(a, N[0]))[0];
  N.forEach(n => { n.t = Math.max(3, 3 + n.s * 2 + Math.floor(rnd() * 5) - (opt.ease ? 3 : 0)); }); if (!opt.noSpot) spotsOf(opt.c).forEach(([i, k]) => { N[i].sp = k; N[i].fort = k === 'fort'; });
  N[0].own = foe; far.own = atk; far.base = true; far.s = 3;
  const st = { 1: 22 * (opt.adv || 1) * (opt.ease ? EASE.adv : 1), 2: 18 + Math.min(4, (opt.lvl || 0) * 5) }; st[1] += 9 * (opt.more || 0); // てきの 街が 多い 大国では、自分の 兵も 多めで 上陸
  N[0].t = st[foe] + (foe === 2 ? Math.max(0, (N.length <= 5 ? 4 : 9) + ({ rush: -6, keep: 7 }[opt.pers] || 0)) : 0); far.t = st[atk]; // てきの 首都は はじめから 兵が 多い(いきなり 首都だけ ねらって おわらない ように)
  N.filter(n => !n.own).sort((a, b) => d2(a, N[0]) - d2(b, N[0])).slice(0, opt.more || 0).forEach(n => { n.own = foe; n.t = 8; });
  const W = { N, E, G: [], M: [], boost: { 1: 0, 2: 0 }, cd: { 1: WAR.CARD0, 2: WAR.CARD0 }, T: 0, over: false, win: false, why: '', ev: [], lost: { 1: 0, 2: 0 }, sent: { 1: 0, 2: 0 }, lvl: opt.lvl || 0, took: 0, fx: WXFX[opt.wx] || {}, pers: opt.pers || '' };
  let capI = 0; W.capI = () => capI;
  const pers = W.pers, seaOf = (a, b) => E.some(e => e.sea && (e.a === a && e.b === b || e.a === b && e.b === a));
  W.can = k => !(W.fx.no || []).includes(k);
  const defOf = n => (n.fort ? WAR.FORT : 1) * (n.own === 0 ? 1 : (n.cap ? 1.3 : n.base ? 1.1 : 1) * (n.own === 2 ? opt.defMul || 1 : 1));
  W.defOf = defOf;
  W.rush = () => 1 + Math.max(0, W.T - WAR.RUSH) * 0.025; // のこり 40びょうから: ラストスパート(せめる 力が だんだん 上がる → にらみあいで 終わらない)
  W.grow = n => n.own ? (WAR.GROW[n.s] + (n.cap || n.base ? WAR.CAPG : 0) + (n.sp === 'fac' ? WAR.FAC : n.sp === 'air' ? WAR.AIRG : 0)) * (W.boost[n.own] > 0 ? WAR.SUP : 1) * (opt.ease && n.own === 2 ? EASE.grow : 1) * (W.fx.grow || 1) : 0;
  W.full = n => WAR.FULL[n.s] + (n.cap || n.base || n.sp === 'fac' ? 10 : 0);
  // src から dst への 道(とちゅうは 自分の 街だけ)
  W.route = (s, d, own) => {
    if (s === d) return null; const pv = { [s]: -1 }, q = [s];
    while (q.length) { const k = q.shift(); for (const m of N[k].nb) if (!(m in pv)) { pv[m] = k; if (m === d) { const r = [d]; let z = k; while (z !== -1) { r.unshift(z); z = pv[z]; } return r; } if (N[m].own === own) q.push(m); } }
    return null;
  };
  // 兵の 半分を 送る。kind: ''(歩く) 'tank'(守りを やぶる) 'heli'(どこへでも とぶ) 'horse'(ぜんいんで はやく)。道が つながって いなくても 空港からは とべる
  W.send = (srcs, dst, own, kind = '') => {
    let ok = 0; if (kind && !W.can(kind)) return 0;
    for (const s of srcs) {
      const n = N[s]; if (n.own !== own || s === dst) continue; const k = kind === 'horse' ? Math.floor(n.t - 1) : Math.floor(n.t / 2); if (k < 1) continue;
      let path = kind === 'heli' ? null : W.route(s, dst, own), fly = false; if (!path && !W.fx.fly && (kind === 'heli' || n.sp === 'air')) { path = [s, dst]; fly = true; } if (!path) continue;
      n.t -= k; ok += k; const g = { own, n: k, n0: k, pw: kind === 'tank' ? WAR.TANK : 1, kind, fly, path, leg: 0, p: 0 }; setLeg(g); W.G.push(g);
    }
    if (ok) { if (kind) W.cd[own] = WAR.CARDT; W.sent[own] += ok; W.ev.push({ k: 'go', own, kind }); }
    return ok;
  };
  const setLeg = g => { const a = N[g.path[g.leg]], b = N[g.path[g.leg + 1]], L = d2(a, b) / avg; g.p = 0; g.dur = g.fly ? Math.min(3.2, Math.max(0.9, L * 1.1)) : Math.min(3.8, Math.max(1.2, L * 2.2)); if (!g.fly) g.dur *= seaOf(a.i, b.i) ? W.fx.sea || 1 : W.fx.land || 1; if (g.kind === 'horse') g.dur /= WAR.HORSE; if (g.fly && g.kind !== 'heli') g.dur *= WAR.AIR; };
  W.art = dst => { const n = N[dst], k = Math.min(n.t, Math.max(WAR.ARTMIN, n.t * WAR.ART)); n.t -= k; if (n.own) W.lost[n.own] += k; n.hit = 1; W.ev.push({ k: 'art', i: dst, n: Math.round(k) }); };
  W.missile = (dst, own) => { W.M.push({ own, i: dst, t: WAR.MISWAIT }); W.ev.push({ k: 'mis', i: dst, own }); }; // 4びょう あとに おちる。だれの 街に なっていても へる
  W.medic = dst => { N[dst].t += WAR.MEDIC; W.ev.push({ k: 'medic', i: dst, n: WAR.MEDIC }); };
  W.eng = dst => { N[dst].fort = true; N[dst].t += WAR.ENG; W.ev.push({ k: 'fort', i: dst }); };
  W.supply = own => { W.boost[own] = WAR.SUPT; W.ev.push({ k: 'sup', own }); };
  // 街を えらぶ 札・すぐ きく 札。つかえたら true
  W.card = (k, own, dst) => { const r = W.can(k) && use(k, own, dst); if (r) W.cd[own] = WAR.CARDT; return r; };
  const use = (k, own, dst) => {
    const n = N[dst];
    if (k === 'art' || k === 'missile') { if (!n || n.own === own) return false; if (k === 'art') W.art(dst); else W.missile(dst, own); return true; }
    if (k === 'medic' || k === 'eng') { if (!n || n.own !== own || (k === 'eng' && n.fort)) return false; W[k](dst); return true; }
    if (k === 'supply') { W.supply(own); return true; } return false;
  };
  const take = (n, own, t) => { const prev = n.own; n.own = own; n.t = Math.max(1, t); W.ev.push({ k: 'take', i: n.i, own, prev }); if (own === 1) W.took++; };
  W.count = own => N.filter(n => n.own === own).length;
  W.sum = own => N.reduce((s, n) => s + (n.own === own ? n.t : 0), 0) + W.G.reduce((s, g) => s + (g.own === own ? g.n : 0), 0);
  const end = (win, why) => { if (W.over) return; W.over = true; W.win = win; W.why = why; W.ev.push({ k: 'end', win, why }); };
  W.step = dt => {
    if (W.over) return; W.T += dt; W.boost[1] -= dt; W.boost[2] -= dt; W.cd[1] -= dt; W.cd[2] -= dt; // 札は 1まい つかうと つぎまで まつ(つづけて つかって すぐ おわらない ように)
    for (const m of W.M) { m.t -= dt; if (m.t > 0) continue; const n = N[m.i]; if (m.k === 'heli') { if (N[m.src].own === m.own && n.own !== m.own) W.send([m.src], m.i, m.own, 'heli'); continue; } if (m.k === 'art') { W.art(m.i); continue; } const k = Math.min(n.t, Math.max(WAR.MISMIN, n.t * (1 - WAR.MIS))); n.t -= k; if (n.own) W.lost[n.own] += k; n.hit = 1; W.ev.push({ k: 'art', i: m.i, n: Math.round(k) }); }
    W.M = W.M.filter(m => m.t > 0);
    for (const n of N) { n.hit = Math.max(0, n.hit - dt * 3); if (n.own && !n.sg.length && n.t < W.full(n)) n.t = Math.min(W.full(n), n.t + W.grow(n) * dt); }
    // とりで: となりの てきの 街を うつ(兵は 1より へらない = とりでだけでは 取れない)
    for (const n of N) if (n.fort && n.own && !W.fx.gun) for (const k of n.nb) { const m = N[k]; if (m.own !== 3 - n.own || m.t <= 1) continue; const d = Math.min(m.t - 1, WAR.GUN * dt); m.t -= d; W.lost[m.own] += d; if (Math.floor(W.T / 1.2) !== Math.floor((W.T - dt) / 1.2)) W.ev.push({ k: 'gun', i: n.i, to: k, own: n.own }); }
    for (const g of W.G) g.p += dt / g.dur;
    // 道の 上で 出会ったら ぶつかって 兵が へる
    for (const g of W.G) if (g.n > 0 && !g.fly) for (const h of W.G) if (h.n > 0 && h.own !== g.own && g.own === 1 && !h.fly) {
      const a = g.path[g.leg], b = g.path[g.leg + 1]; if (h.path[h.leg] !== b || h.path[h.leg + 1] !== a || g.p + h.p < 1) continue;
      const m = Math.min(g.n * g.pw, h.n * h.pw); g.n -= m / g.pw; h.n -= m / h.pw; W.lost[1] += m / g.pw; W.lost[2] += m / h.pw; W.ev.push({ k: 'clash', a, b, p: Math.min(1, g.p), n: Math.round(m) });
    }
    for (const g of W.G) if (g.n > 0.5 && g.p >= 1) {
      const n = N[g.path[g.leg + 1]];
      if (n.own === g.own && g.leg + 2 < g.path.length) { g.leg++; setLeg(g); continue; }
      if (n.own === g.own) { n.t += g.n; W.ev.push({ k: 'in', i: n.i, own: g.own, n: Math.round(g.n) }); } else n.sg.push({ own: g.own, n: g.n, pw: g.pw, r: Math.max(10, g.n * 1.5) });
      g.n = 0;
    }
    W.G = W.G.filter(g => g.n > 0.5);
    // 着いた 兵と 守りの たたかい: 1人ずつ へって いく
    for (const n of N) {
      for (const s of n.sg) {
        if (s.own === n.own) { n.t += s.n; s.n = 0; continue; }
        const d = Math.min(s.n, s.r * dt), f = s.pw * W.rush() / defOf(n); let used = d;
        if (n.t <= d * f) used = n.t / f;
        n.t -= used * f; s.n -= used; W.lost[s.own] += used; if (n.own) W.lost[n.own] += used * f; n.hit = 1;
        W.ev.push({ k: 'hit', i: n.i, own: s.own });
        if (n.t <= 0.001 && s.n > 0.01) { take(n, s.own, s.n); s.n = 0; }
      }
      n.sg = n.sg.filter(s => s.n > 0.01);
    }
    if (N[capI].own !== foe) { // 首都が おちた
      const nx = opt.boss && !W.phase2 && N.filter(n => n.own === foe).sort((a, b) => b.t + (b.sp ? 4 : 0) - a.t - (a.sp ? 4 : 0))[0];
      if (!nx) return end(foe === 2, 'cap');
      W.phase2 = true; N[capI].cap = false; capI = nx.i; nx.cap = true; const add = Math.round(BOSS.move[opt.boss] * (1 - Math.min(0.8, (opt.hurt || 0) * 1.6))); nx.t += add; W.ev.push({ k: 'cap2', i: nx.i, n: add });
    }
    if (!N.some(n => n.own === atk) && !W.G.some(g => g.own === atk) && !N.some(n => n.sg.some(s => s.own === atk))) return end(atk === 2, 'all');
    if (W.T >= WAR.TMAX) end(opt.defend ? true : W.count(1) > W.count(2) || (W.count(1) === W.count(2) && W.sum(1) > W.sum(2)), 'time');
  };
  // ---- てき(と 自動対戦の 自分)の 考え方
  // aim: 手うすな 街を ねらって、かてる 数だけ 近くの 街から まとめて 送る。かてる 所が なければ 前の 街へ 兵を よせる
  // o.w = 特別な 街を どれだけ ほしがるか、o.kind = つかう 札(tank/horse/heli)
  W.plan = (own, o = {}) => {
    let best = null; const K = o.kind || '', air = !W.fx.fly && (K === 'heli' || N.some(m => m.own === own && m.sp === 'air' && m.t >= 6)), w = o.w == null ? 0.5 : o.w;
    for (const n of N) {
      if (n.own === own) continue;
      if (!air && !n.nb.some(k => N[k].own === own)) continue;
      if (o.only && !o.only.has(n.i)) continue;
      const src = N.filter(m => m.own === own && m.t >= Math.max(6, (o.hold || 0) * 2) && !(o.stay && m.cap && m.t < 34)).map(m => ({ i: m.i, t: m.t, r: K === 'heli' ? [m.i, n.i] : W.route(m.i, n.i, own) || (m.sp === 'air' && !W.fx.fly ? [m.i, n.i] : null) })).filter(m => m.r && m.r.length <= 4).sort((a, b) => a.r.length - b.r.length || b.t - a.t); if (!src.length) continue;
      const inc = W.G.filter(g => g.own === own && g.path[g.path.length - 1] === n.i).reduce((s, g) => s + g.n * g.pw, 0) + n.sg.filter(s => s.own === own).reduce((s, g) => s + g.n * g.pw, 0);
      const need = ((n.t + W.grow(n) * 3) * defOf(n) / W.rush() + 2 - inc) / (K === 'tank' ? WAR.TANK : 1); if (need <= 0) continue;
      let sum = 0; const use = []; for (const m of src) { sum += Math.floor(K === 'horse' ? m.t - 1 : m.t / 2); use.push(m.i); if (sum > need) break; }
      if (sum <= need) continue;
      const v = (WAR.GROW[n.s] * 10 + (n.own ? 4 : 0) + (n.cap || n.base ? (o.cap == null ? 30 : o.cap) : 0) + (n.sp ? 14 * w : 0)) / (need + 4); if (!best || v > best.v) best = { v, use, dst: n.i };
    }
    return best;
  };
  W.aim = (own, o) => {
    const best = W.plan(own, o); if (best) { W.send(best.use, best.dst, own); return true; }
    const front = n => n.nb.some(k => N[k].own !== own), back = N.filter(n => n.own === own && n.t > 12 && !front(n)).sort((a, b) => b.t - a.t)[0];
    if (back) { const f = N.filter(n => n.own === own && front(n)).map(n => ({ n, r: W.route(back.i, n.i, own) })).filter(o => o.r).sort((a, b) => a.r.length - b.r.length)[0]; if (f) { W.send([back.i], f.n.i, own); return true; } }
    return false;
  };
  // 札を いつ どこに つかうか(自動対戦と、のちの てきの 札)。つかったら true
  W.think = (k, own) => {
    if (W.cd[own] > 0 || !W.can(k)) return false;
    const foeN = N.filter(n => n.own === 3 - own && n.nb.some(j => N[j].own === own)).sort((a, b) => b.t - a.t)[0], goal = defendCap(own);
    if (k === 'tank' || k === 'horse' || k === 'heli') { const p = W.plan(own, { kind: k }); if (!p) return false; const n = N[p.dst]; if (!(n.cap || n.base || (n.sp && n.own) || W.T > 35)) return false; return !!W.send(p.use, p.dst, own, k); }
    if (k === 'art' || k === 'missile') { const t = goal && goal.nb.some(j => N[j].own === own) && goal.t > 14 ? goal : foeN; return !!t && t.t > 18 && W.card(k, own, t.i); }
    const mine = N.filter(n => n.own === own && n.nb.some(j => N[j].own !== own)).sort((a, b) => a.t - b.t);
    if (k === 'medic') { const n = mine.filter(n => n.nb.some(j => N[j].own === 3 - own))[0]; return !!n && W.card(k, own, n.i); }
    if (k === 'eng') { const n = mine.filter(n => !n.fort && n.nb.some(j => N[j].own === 3 - own)).sort((a, b) => (b.base || b.cap || b.sp ? 1 : 0) - (a.base || a.cap || a.sp ? 1 : 0))[0]; return !!n && W.card(k, own, n.i); }
    return k === 'supply' && (W.count(own) >= 4 || W.T > 22) && W.card(k, own);
  };
  const defendCap = own => N.find(n => (n.cap || n.base) && n.own === 3 - own);
  W.random = own => { const s = N.filter(n => n.own === own && n.t >= 2); if (!s.length) return; const a = s[Math.floor(rnd() * s.length)]; W.send([a.i], a.nb[Math.floor(rnd() * a.nb.length)], own); };
  // 大国の 札: 1.5びょう前に ねらう 街が わかる(兵を 外へ 送れば よけられる)
  let bossT = BOSS.first, bossN = 0;
  const bossCard = dt => {
    if (!opt.boss || bossN >= BOSS.max[opt.boss] - ((opt.hurt || 0) > 0.3 ? 1 : 0) || (bossT -= dt) > 0) return; const own = N.filter(n => n.own === 1); if (!own.length) return;
    const heli = opt.boss === 2 && bossN % 2 === 1 && W.can('heli'), warn = BOSS.warn * (opt.ease ? 1.7 : 1); let m = null;
    if (heli) { const s = N.filter(n => n.own === 2 && n.t > 14).sort((a, b) => b.t - a.t)[0], t = own.slice().sort((a, b) => a.t - b.t)[0]; if (s) m = { k: 'heli', src: s.i, i: t.i }; }
    else if (W.can('art')) { const t = own.slice().sort((a, b) => b.t - a.t)[0]; if (t.t >= 14) m = { k: 'art', i: t.i }; }
    if (!m) { bossT = 3; return; } bossN++; bossT = BOSS.every[opt.boss] * (opt.ease ? 1.3 : 1); Object.assign(m, { own: 2, t: warn }); W.M.push(m); W.ev.push({ k: 'warn', i: m.i, c: m.k });
  };
  let next = 5 - (opt.lvl || 0) * 0.7;
  let peek = 8;
  W.enemy = dt => {
    bossCard(dt);
    if (pers === 'sly' && (peek -= dt) < 0) { // からに なった 街を すぐ ねらう
      peek = (2.6 - 0.4 * (opt.lvl || 0)) * (opt.ease ? 1.6 : 1); const t = N.filter(n => n.own === 1 && n.t < 8 && !W.G.some(g => g.own === 2 && g.path[g.path.length - 1] === n.i)).sort((a, b) => a.t - b.t);
      for (const n of t) { const s = n.nb.map(k => N[k]).filter(m => m.own === 2 && Math.floor(m.t / 2) > n.t + 3).sort((a, b) => b.t - a.t)[0]; if (s) { W.send([s.i], n.i, 2); break; } }
    }
    next -= dt; if (next > 0) return; const L = opt.lvl || 0; next = (6.4 - 1.15 * L) * (opt.ease ? EASE.slow : 1) * ({ rush: 0.65, keep: 0.95, sly: 1.6 }[pers] || 1) * (0.8 + rnd() * 0.4); if (rnd() < 0.42 + 0.16 * L + (pers === 'rush' ? 0.25 : 0)) W.aim(2, { w: L > 1 ? 1 : 0.4, stay: pers === 'keep' }); else if (rnd() < 0.5) W.random(2); };
  return W;
}
// 「やさしい」: 自分の 始めの 兵が 多い・白い 街の 兵が 少ない・てきが ゆっくり
const EASE = { adv: 1.1, slow: 1.15, grow: 0.9 };
// この国の バトルの むずかしさ(てきの かしこさ・始めの 街の 数・自分の 始めの 兵)
// おなじ 国に 3回 つづけて 負けたら、おうえんの 兵が すこしずつ ふえる(行きどまりに ならない ように)
const helpOf = (c, defend) => defend ? 0 : clamp((((G().fail || {})[c] || 0) - 2) * 0.12, 0, 1.2);
function warSetup(c, f, defend) {
  const g = G(), h = defend ? 0 : g.hurt[c] || 0, r = myValue() / Math.max(1, f.V), t = BY[f.owner].tier;
  const lvl = clamp([0, 0.8, 1.4][t - 1] + (BY[c].rank > 0.6 ? 0.3 : 0) + [-0.5, 0.1, 0.8][g.diff] + Math.min(0.8, myCount() / 75) - h * 1.5, 0, 3);
  const n = myCount(); // 新しい ことは すこしずつ: 2か国めから 特別な 街、5か国から 性格、8か国から 天気(wxOf)
  return { c, lvl, noSpot: n < 2, pers: n < 5 ? '' : defend ? 'rush' : persOf(c), wx: (wxOf(c) || {}).k, ease: g.diff === 0, hurt: h, boss: !defend && t >= 2 && f.owner === c ? t - 1 : 0, more: defend ? 1 : t >= 2 ? 1 : 0, defend, defMul: f.defMul || 1, adv: clamp(Math.pow(r, 0.2), 0.85, 1.25) * (1 + h * 0.6) + helpOf(c, defend) }; // h: まえに 負けた 国は てきが へっている(つづけて 負けても いつかは かてる)
}
