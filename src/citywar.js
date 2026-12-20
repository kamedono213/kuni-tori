// ---------- バトル「街とり」の ルール(画面なし。tools/warsim.js でも 同じ ものを 使う)
// 国の 形の 中の 街を、街から 街へ 兵を 送って とりあう。持ち主 own: 0=だれの でもない 1=自分 2=てき
const WAR = { TMAX: 90, RUSH: 50, GROW: [0, 0.7, 0.95, 1.2], CAPG: 0.3, FULL: [0, 36, 44, 52], TANK: 2, ART: 0.5, ARTMIN: 10 };
// opt = { c: 戦場の 国, adv: 自分の 始めの 兵の 倍率(0.85〜1.25), lvl: てきの かしこさ 0〜3, more: てきが 始めから もつ 街の 数, defend: 自分の 首都を まもる, defMul, rnd }
function makeWar(opt) {
  const rnd = opt.rnd || Math.random, D = CITY[opt.c], foe = opt.defend ? 1 : 2, atk = 3 - foe; // foe = 首都を もっている 側
  const N = D[3].map((a, i) => ({ i, x: a[0], y: a[1], n: a[2], s: a[3], b: a[4], rd: a[5] || '', own: 0, t: 0, cap: i === 0, base: false, nb: [], sg: [], hit: 0 }));
  const E = D[4].map(e => ({ a: e[0], b: e[1], sea: e[2], len: Math.hypot(N[e[0]].x - N[e[1]].x, N[e[0]].y - N[e[1]].y) }));
  E.forEach(e => { N[e.a].nb.push(e.b); N[e.b].nb.push(e.a); });
  const avg = E.reduce((s, e) => s + e.len, 0) / E.length, d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const far = N.slice(1).sort((a, b) => d2(b, N[0]) - d2(a, N[0]))[0];
  N.forEach(n => { n.t = 3 + n.s * 2 + Math.floor(rnd() * 5); });
  N[0].own = foe; far.own = atk; far.base = true; far.s = 3;
  const st = { 1: 22 * (opt.adv || 1), 2: 18 + Math.min(4, (opt.lvl || 0) * 5) }; st[1] += 9 * (opt.more || 0); // てきの 街が 多い 大国では、自分の 兵も 多めで 上陸
  N[0].t = st[foe]; far.t = st[atk];
  N.filter(n => !n.own).sort((a, b) => d2(a, N[0]) - d2(b, N[0])).slice(0, opt.more || 0).forEach(n => { n.own = foe; n.t = 8; });
  const W = { N, E, G: [], T: 0, over: false, win: false, why: '', ev: [], lost: { 1: 0, 2: 0 }, sent: { 1: 0, 2: 0 }, lvl: opt.lvl || 0, took: 0 };
  const defOf = n => n.own === 0 ? 1 : (n.cap || n.base ? 1.1 : 1) * (n.own === 2 ? opt.defMul || 1 : 1);
  W.defOf = defOf;
  W.rush = () => 1 + Math.max(0, W.T - WAR.RUSH) * 0.025; // のこり 40びょうから: ラストスパート(せめる 力が だんだん 上がる → にらみあいで 終わらない)
  W.grow = n => n.own ? WAR.GROW[n.s] + (n.cap || n.base ? WAR.CAPG : 0) : 0;
  W.full = n => WAR.FULL[n.s] + (n.cap || n.base ? 10 : 0);
  // src から dst への 道(とちゅうは 自分の 街だけ)
  W.route = (s, d, own) => {
    if (s === d) return null; const pv = { [s]: -1 }, q = [s];
    while (q.length) { const k = q.shift(); for (const m of N[k].nb) if (!(m in pv)) { pv[m] = k; if (m === d) { const r = [d]; let z = k; while (z !== -1) { r.unshift(z); z = pv[z]; } return r; } if (N[m].own === own) q.push(m); } }
    return null;
  };
  // 兵の 半分を 送る。kind: ''(歩く) 'tank'(守りを やぶる) 'heli'(どこへでも とぶ)
  W.send = (srcs, dst, own, kind = '') => {
    let ok = 0;
    for (const s of srcs) {
      const n = N[s]; if (n.own !== own || s === dst) continue; const k = Math.floor(n.t / 2); if (k < 1) continue;
      const path = kind === 'heli' ? [s, dst] : W.route(s, dst, own); if (!path) continue;
      n.t -= k; ok += k; const g = { own, n: k, n0: k, pw: kind === 'tank' ? WAR.TANK : 1, kind, path, leg: 0, p: 0 }; setLeg(g); W.G.push(g);
    }
    if (ok) { W.sent[own] += ok; W.ev.push({ k: 'go', own, kind }); }
    return ok;
  };
  const setLeg = g => { const a = N[g.path[g.leg]], b = N[g.path[g.leg + 1]], L = d2(a, b) / avg; g.p = 0; g.dur = g.kind === 'heli' ? Math.min(3.2, Math.max(0.9, L * 1.1)) : Math.min(3.8, Math.max(1.2, L * 2.2)); };
  W.art = dst => { const n = N[dst], k = Math.min(n.t, Math.max(WAR.ARTMIN, n.t * WAR.ART)); n.t -= k; if (n.own) W.lost[n.own] += k; n.hit = 1; W.ev.push({ k: 'art', i: dst, n: Math.round(k) }); };
  const take = (n, own, t) => { const prev = n.own; n.own = own; n.t = Math.max(1, t); W.ev.push({ k: 'take', i: n.i, own, prev }); if (own === 1) W.took++; };
  W.count = own => N.filter(n => n.own === own).length;
  W.sum = own => N.reduce((s, n) => s + (n.own === own ? n.t : 0), 0) + W.G.reduce((s, g) => s + (g.own === own ? g.n : 0), 0);
  const end = (win, why) => { if (W.over) return; W.over = true; W.win = win; W.why = why; W.ev.push({ k: 'end', win, why }); };
  W.step = dt => {
    if (W.over) return; W.T += dt;
    for (const n of N) { n.hit = Math.max(0, n.hit - dt * 3); if (n.own && !n.sg.length && n.t < W.full(n)) n.t = Math.min(W.full(n), n.t + W.grow(n) * dt); }
    for (const g of W.G) g.p += dt / g.dur;
    // 道の 上で 出会ったら ぶつかって 兵が へる
    for (const g of W.G) if (g.n > 0 && g.kind !== 'heli') for (const h of W.G) if (h.n > 0 && h.own !== g.own && g.own === 1 && h.kind !== 'heli') {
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
    if (N[0].own !== foe) return end(foe === 2, 'cap'); // 首都が おちた
    if (!N.some(n => n.own === atk) && !W.G.some(g => g.own === atk) && !N.some(n => n.sg.some(s => s.own === atk))) return end(atk === 2, 'all');
    if (W.T >= WAR.TMAX) end(opt.defend ? true : W.count(1) > W.count(2) || (W.count(1) === W.count(2) && W.sum(1) > W.sum(2)), 'time');
  };
  // ---- てき(と 自動対戦の 自分)の 考え方
  // aim: 手うすな 街を ねらって、かてる 数だけ 近くの 街から まとめて 送る。かてる 所が なければ 前の 街へ 兵を よせる
  W.aim = own => {
    let best = null;
    for (const n of N) {
      if (n.own === own) continue;
      if (!n.nb.some(k => N[k].own === own)) continue;
      const src = N.filter(m => m.own === own && m.t >= 6).map(m => ({ i: m.i, t: m.t, r: W.route(m.i, n.i, own) })).filter(m => m.r && m.r.length <= 4).sort((a, b) => a.r.length - b.r.length || b.t - a.t); if (!src.length) continue;
      const inc = W.G.filter(g => g.own === own && g.path[g.path.length - 1] === n.i).reduce((s, g) => s + g.n, 0) + n.sg.filter(s => s.own === own).reduce((s, g) => s + g.n, 0);
      const need = (n.t + W.grow(n) * 3) * defOf(n) / W.rush() + 2 - inc; if (need <= 0) continue;
      let sum = 0; const use = []; for (const m of src) { sum += Math.floor(m.t / 2); use.push(m.i); if (sum > need) break; }
      if (sum <= need) continue;
      const v = (WAR.GROW[n.s] * 10 + (n.own ? 4 : 0) + (n.cap || n.base ? 30 : 0)) / (need + 4); if (!best || v > best.v) best = { v, use, dst: n.i };
    }
    if (best) { W.send(best.use, best.dst, own); return true; }
    const front = n => n.nb.some(k => N[k].own !== own), back = N.filter(n => n.own === own && n.t > 12 && !front(n)).sort((a, b) => b.t - a.t)[0];
    if (back) { const f = N.filter(n => n.own === own && front(n)).map(n => ({ n, r: W.route(back.i, n.i, own) })).filter(o => o.r).sort((a, b) => a.r.length - b.r.length)[0]; if (f) { W.send([back.i], f.n.i, own); return true; } }
    return false;
  };
  W.random = own => { const s = N.filter(n => n.own === own && n.t >= 2); if (!s.length) return; const a = s[Math.floor(rnd() * s.length)]; W.send([a.i], a.nb[Math.floor(rnd() * a.nb.length)], own); };
  let next = 3.5 - (opt.lvl || 0) * 0.5;
  W.enemy = dt => { next -= dt; if (next > 0) return; const L = opt.lvl || 0; next = (5 - 0.95 * L) * (0.8 + rnd() * 0.4); if (rnd() < 0.42 + 0.16 * L) W.aim(2); else if (rnd() < 0.5) W.random(2); };
  return W;
}
// この国の バトルの むずかしさ(てきの かしこさ・始めの 街の 数・自分の 始めの 兵)
function warSetup(c, f, defend) {
  const g = G(), h = defend ? 0 : g.hurt[c] || 0, r = myValue() / Math.max(1, f.V), t = BY[f.owner].tier;
  const lvl = clamp([0, 0.8, 1.4][t - 1] + (BY[c].rank > 0.6 ? 0.3 : 0) + [-0.5, 0.1, 0.8][g.diff] + Math.min(0.5, myCount() / 150) - h * 1.5, 0, 3);
  return { c, lvl, more: defend ? 1 : t >= 2 ? 1 : 0, defend, defMul: f.defMul || 1, adv: clamp(Math.pow(r, 0.2), 0.85, 1.25) * (1 + h * 0.6) }; // h: まえに 負けた 国は てきが へっている(つづけて 負けても いつかは かてる)
}
