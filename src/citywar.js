// ---------- バトル「街とり」の ルール(画面なし。tools/warsim.js でも 同じ ものを 使う)
// 国の 形の 中の 街を、街から 街へ 兵を 送って とりあう。持ち主 own: 0=だれの でもない 1=自分 2=てき
// 街の 兵は 歩兵(数 n.t)と 兵器(n.u)。札を つかうと 兵器が 自分の 街に 出て、たおされるまで のこる(Ver4.1)
const WAR = { TMAX: 90, RUSH: 50, GROW: [0, 0.7, 0.95, 1.2], CAPG: 0.3, FULL: [0, 36, 44, 52], FORT: 1.3, GUN: 0.6, FAC: 1.8, AIR: 0.6, AIRG: 0.8, MIS: 0.35, MISMIN: 12, MISWAIT: 4, ENG: 1, CARD0: 3, CARDT: 8, ARTCD: 4, ARTD: 6, ARTTK: 5, NEU: 2.2, MEDG: 0.8, MEDH: 0.6, SUPG: 1.5 };
// 兵器。hp=兵 何人ぶんの かたさ / pw=せめる 強さ / sp=進む 時間の 倍率 / go=なぞると いっしょに 進む(大砲・救急車・補給車は 街に のこる)
const UNIT = {
  tank: { hp: 7, pw: 1.8, sp: 1.5, go: 1 }, // 歩兵に つよい(歩兵の こうげきは 半分しか きかない)。おそい
  horse: { hp: 5, pw: 1.3, sp: 0.4, go: 1 }, // とても はやい。白い 街と 大砲に つよい
  heli: { hp: 5, pw: 1.2, go: 1 }, // 街の 歩兵を のせて どこへも とぶ
  art: { hp: 4, pw: 0.5 }, // となりの 街を うつ。戦車に つよい
  medic: { hp: 3, pw: 0.5 }, // いる 街の 兵が はやく ふえる・兵器が なおる
  supply: { hp: 3, pw: 0.5 }, // いる 街と となりの 自分の 街が はやく ふえる
};
// じゃんけん: せめる 側 a(''=歩兵)が まもる 兵器 d に あたえる ききめ
const VS = (a, d) => d === 'tank' ? (a === 'tank' ? 1 : 0.6) : d === 'art' && a === 'horse' ? 3 : 1;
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
// opt = { c: 戦場の 国, adv: 自分の 始めの 兵の 倍率(0.85〜1.25), lvl: てきの かしこさ 0〜3, more: てきが 始めから もつ 街の 数, defend: 自分の 首都を まもる, defMul, rnd,
//   eu: てきが 出す 兵器 ['tank',…], ulv: 自分の 兵器の Lv {tank:2,…}, elv: てきの 兵器の Lv }
function makeWar(opt) {
  const rnd = opt.rnd || Math.random, D = CITY[opt.c], foe = opt.defend ? 1 : 2, atk = 3 - foe; // foe = 首都を もっている 側
  const N = D[3].map((a, i) => ({ i, x: a[0], y: a[1], n: a[2], s: a[3], b: a[4], rd: a[5] || '', own: 0, t: 0, u: [], cap: i === 0, base: false, sp: '', fort: false, nb: [], sg: [], hit: 0 }));
  const E = D[4].map(e => ({ a: e[0], b: e[1], sea: e[2], len: Math.hypot(N[e[0]].x - N[e[1]].x, N[e[0]].y - N[e[1]].y) }));
  E.forEach(e => { N[e.a].nb.push(e.b); N[e.b].nb.push(e.a); });
  const avg = E.reduce((s, e) => s + e.len, 0) / E.length, d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const far = N.slice(1).sort((a, b) => d2(b, N[0]) - d2(a, N[0]))[0];
  N.forEach(n => { n.t = Math.max(3, 3 + n.s * 2 + Math.floor(rnd() * 5) - (opt.ease ? 3 : 0)); }); if (!opt.noSpot) spotsOf(opt.c).forEach(([i, k]) => { N[i].sp = k; N[i].fort = k === 'fort'; });
  N[0].own = foe; far.own = atk; far.base = true; far.s = 3;
  const st = { 1: 22 * (opt.adv || 1) * (opt.ease ? EASE.adv : 1), 2: 18 + Math.min(4, (opt.lvl || 0) * 5) }; st[1] += 13 * (opt.more || 0); // てきの 街が 多い 大国では、自分の 兵も 多めで 上陸
  N[0].t = st[foe] + (foe === 2 ? Math.max(0, (N.length <= 5 ? 4 : 9) + ({ rush: -6, keep: 7 }[opt.pers] || 0)) : 0); far.t = st[atk]; // てきの 首都は はじめから 兵が 多い(いきなり 首都だけ ねらって おわらない ように)
  N.filter(n => !n.own).sort((a, b) => d2(a, N[0]) - d2(b, N[0])).slice(0, opt.more || 0).forEach(n => { n.own = foe; n.t = 8; });
  const W = { N, E, G: [], M: [], cd: { 1: WAR.CARD0, 2: 0 }, T: 0, over: false, win: false, why: '', ev: [], lost: { 1: 0, 2: 0 }, sent: { 1: 0, 2: 0 }, lvl: opt.lvl || 0, took: 0, fx: WXFX[opt.wx] || {}, pers: opt.pers || '', es: { neu: 0, me: 0, two: 0 }, et: { neu: 0, me: 0 }, kill: { 1: 0, 2: 0 } };
  let capI = 0; W.capI = () => capI;
  const pers = W.pers, seaOf = (a, b) => E.some(e => e.sea && (e.a === a && e.b === b || e.a === b && e.b === a));
  W.can = k => !(W.fx.no || []).includes(k);
  const defOf = n => (n.fort ? WAR.FORT : 1) * (n.own === 0 ? 1 : (n.cap ? 1.3 : n.base ? 1.1 : 1) * (n.own === 2 ? opt.defMul || 1 : 1));
  W.defOf = defOf;
  W.mkU = (k, own) => { const h = UNIT[k].hp * lvMult(own === 1 ? (opt.ulv || {})[k] : opt.elv || 1); return { k, hp: h, mx: h, cd: 1.5 }; };
  // 兵器の かたさ(歩兵で せめた 時の 兵 何人ぶん)
  W.uDef = n => n.u.reduce((s, u) => s + u.hp / VS('', u.k), 0);
  W.rush = () => 1 + Math.max(0, W.T - WAR.RUSH) * 0.025; // のこり 40びょうから: ラストスパート(せめる 力が だんだん 上がる → にらみあいで 終わらない)
  const has = (n, k) => n.u.some(u => u.k === k);
  W.grow = n => n.own ? (WAR.GROW[n.s] + (n.cap || n.base ? WAR.CAPG : 0) + (n.sp === 'fac' ? WAR.FAC : n.sp === 'air' ? WAR.AIRG : 0) + n.u.filter(u => u.k === 'medic').length * WAR.MEDG) * (has(n, 'supply') || n.nb.some(k => N[k].own === n.own && has(N[k], 'supply')) ? WAR.SUPG : 1) * (opt.ease && n.own === 2 ? EASE.grow : 1) * (W.fx.grow || 1) : 0;
  W.full = n => WAR.FULL[n.s] + (n.cap || n.base || n.sp === 'fac' ? 10 : 0);
  // src から dst への 道(とちゅうは 自分の 街だけ)
  W.route = (s, d, own) => {
    if (s === d) return null; const pv = { [s]: -1 }, q = [s];
    while (q.length) { const k = q.shift(); for (const m of N[k].nb) if (!(m in pv)) { pv[m] = k; if (m === d) { const r = [d]; let z = k; while (z !== -1) { r.unshift(z); z = pv[z]; } return r; } if (N[m].own === own) q.push(m); } }
    return null;
  };
  // なぞって 送る: 歩兵は 半分、動く 兵器(戦車・騎兵・ヘリ)は ぜんぶ。兵器は 種類ごとに 分かれて 自分の 速さで 進む。ヘリが いれば 歩兵を のせて とぶ
  const mkG = (own, n, k, path, fly, mx) => { const g = { own, n, n0: n, k, mx: mx || 0, pw: k ? UNIT[k].pw : 1, fly, path, leg: 0, p: 0, inf: 0 }; setLeg(g); W.G.push(g); return g; };
  W.send = (srcs, dst, own) => {
    let ok = 0;
    for (const s of srcs) {
      const n = N[s]; if (n.own !== own || s === dst) continue;
      const k = Math.floor(n.t / 2), path = W.route(s, dst, own), heli = !W.fx.fly && n.u.find(u => u.k === 'heli'), air = !W.fx.fly && n.sp === 'air';
      if (heli) { n.u.splice(n.u.indexOf(heli), 1); const g = mkG(own, heli.hp, 'heli', [s, dst], true, heli.mx); if (k >= 1) { g.inf = k; n.t -= k; } ok += k + 1; }
      else if (k >= 1 && (path || air)) { n.t -= k; ok += k; mkG(own, k, '', path || [s, dst], !path); }
      if (path) for (const u of n.u.filter(u => UNIT[u.k].go && u.k !== 'heli')) { n.u.splice(n.u.indexOf(u), 1); mkG(own, u.hp, u.k, path, false, u.mx); ok++; }
    }
    if (ok) { W.sent[own] += ok; W.ev.push({ k: 'go', own }); if (own === 2) W.es[N[dst].own === 0 ? 'neu' : 'me']++; }
    return ok;
  };
  const setLeg = g => { const a = N[g.path[g.leg]], b = N[g.path[g.leg + 1]], L = d2(a, b) / avg; g.p = 0; g.dur = g.fly ? Math.min(3.2, Math.max(0.9, L * 1.1)) : Math.min(3.8, Math.max(1.2, L * 2.2)); if (!g.fly) g.dur *= (seaOf(a.i, b.i) ? W.fx.sea || 1 : W.fx.land || 1) * (g.k ? UNIT[g.k].sp || 1 : 1); if (g.fly && g.k !== 'heli') g.dur *= WAR.AIR; };
  const hurtU = (n, u, d) => { u.hp -= d; if (n.own) W.lost[n.own] += d; if (u.hp <= 0.01) { n.u.splice(n.u.indexOf(u), 1); W.kill[n.own]++; W.ev.push({ k: 'kill', i: n.i, u: u.k, own: n.own }); } };
  W.missile = (dst, own) => { W.M.push({ own, i: dst, t: WAR.MISWAIT }); W.ev.push({ k: 'mis', i: dst, own }); }; // 4びょう あとに おちる。だれの 街に なっていても へる
  W.art = dst => { const n = N[dst], k = Math.min(n.t, Math.max(6, n.t * 0.5)); n.t -= k; if (n.own) W.lost[n.own] += k; const tk = n.u.find(u => u.k === 'tank'); if (tk) hurtU(n, tk, WAR.ARTTK); n.hit = 1; W.ev.push({ k: 'art', i: dst, n: Math.round(k) }); }; // 大国の 予告つき 大砲
  // 札: 兵器は 自分の 街に 出す / 工兵車は 自分の 街を とりでに / ミサイルは てきか 白い 街へ。つかえたら true
  W.card = (k, own, dst) => { const r = W.can(k) && W.cd[own] <= 0 && use(k, own, dst); if (r) W.cd[own] = own === 1 ? WAR.CARDT : 0; return r; };
  const use = (k, own, dst) => {
    const n = N[dst]; if (!n) return false;
    if (UNIT[k]) { if (n.own !== own) return false; n.u.push(W.mkU(k, own)); W.ev.push({ k: 'dep', i: dst, u: k, own }); return true; }
    if (k === 'missile') { if (n.own === own) return false; W.missile(dst, own); return true; }
    if (k === 'eng') { if (n.own !== own || n.fort) return false; n.fort = true; n.t += WAR.ENG; W.ev.push({ k: 'fort', i: dst }); return true; }
    return false;
  };
  const take = (n, s) => { const prev = n.own; n.own = s.own; n.u = []; if (s.k) { n.t = 0; n.u.push({ k: s.k, hp: s.n, mx: s.mx || s.n, cd: 1 }); } else n.t = Math.max(1, s.n); W.ev.push({ k: 'take', i: n.i, own: s.own, prev }); if (s.own === 1) W.took++; if (s.own === 2) W.et[prev ? 'me' : 'neu']++; };
  const land = (n, s) => { if (s.k) n.u.push({ k: s.k, hp: s.n, mx: s.mx || s.n, cd: 1 }); else n.t += s.n; };
  W.count = own => N.filter(n => n.own === own).length;
  W.sum = own => N.reduce((s, n) => s + (n.own === own ? n.t + n.u.reduce((a, u) => a + u.hp, 0) : 0), 0) + W.G.reduce((s, g) => s + (g.own === own ? g.n + g.inf : 0), 0);
  const end = (win, why) => { if (W.over) return; W.over = true; W.win = win; W.why = why; W.ev.push({ k: 'end', win, why }); };
  const arrive = (g, n) => { const L = [{ own: g.own, n: g.n, k: g.k, mx: g.mx, pw: g.pw }]; if (g.inf) L.unshift({ own: g.own, n: g.inf, k: '', pw: 1 }); for (const s of L) { if (n.own === g.own) { land(n, s); W.ev.push({ k: 'in', i: n.i, own: g.own, n: Math.round(s.n) }); } else { s.r = Math.max(8, s.n * 1.5); s.from = g.path[g.leg]; n.sg.push(s); } } };
  W.step = dt => {
    if (W.over) return; W.T += dt; W.cd[1] -= dt; W.cd[2] -= dt; // 札は 1まい つかうと つぎまで まつ
    for (const m of W.M) { m.t -= dt; if (m.t > 0) continue; const n = N[m.i]; if (m.k === 'heli') { if (N[m.src].own === m.own && n.own !== m.own) { N[m.src].u.push(W.mkU('heli', m.own)); W.send([m.src], m.i, m.own); } continue; } if (m.k === 'art') { W.art(m.i); continue; } const k = Math.min(n.t, Math.max(WAR.MISMIN, n.t * (1 - WAR.MIS))); n.t -= k; if (n.own) W.lost[n.own] += k; n.u.slice().forEach(u => hurtU(n, u, u.mx * 0.6)); n.hit = 1; W.ev.push({ k: 'art', i: m.i, n: Math.round(k) }); }
    W.M = W.M.filter(m => m.t > 0);
    for (const n of N) {
      n.hit = Math.max(0, n.hit - dt * 3); if (n.own && !n.sg.length && n.t < W.full(n)) n.t = Math.min(W.full(n), n.t + W.grow(n) * dt);
      if (n.own && !n.sg.length && has(n, 'medic')) n.u.forEach(u => { u.hp = Math.min(u.mx, u.hp + WAR.MEDH * dt); });
    }
    // とりで: となりの てきの 街を うつ(兵は 1より へらない = とりでだけでは 取れない)
    for (const n of N) if (n.fort && n.own && !W.fx.gun) for (const k of n.nb) { const m = N[k]; if (m.own !== 3 - n.own || m.t <= 1) continue; const d = Math.min(m.t - 1, WAR.GUN * dt); m.t -= d; W.lost[m.own] += d; if (Math.floor(W.T / 1.2) !== Math.floor((W.T - dt) / 1.2)) W.ev.push({ k: 'gun', i: n.i, to: k, own: n.own }); }
    // 大砲: 3びょうごとに となりの てきの 街(なければ 白い 街)を うつ。戦車が いれば 戦車を ねらう
    if (W.can('art')) for (const n of N) if (n.own) for (const u of n.u) if (u.k === 'art' && (u.cd -= dt) <= 0) {
      const ms = n.nb.map(k => N[k]), t = ms.filter(m => m.own === 3 - n.own).sort((a, b) => has(b, 'tank') - has(a, 'tank') || b.t - a.t)[0] || ms.filter(m => !m.own && m.t > 2).sort((a, b) => b.t - a.t)[0];
      if (!t) { u.cd = 0.5; continue; } u.cd = WAR.ARTCD; const lv = u.mx / UNIT.art.hp, tk = t.u.find(v => v.k === 'tank');
      let d = 0; if (tk) { d = WAR.ARTTK * lv; hurtU(t, tk, d); } else { d = Math.min(Math.max(0, t.t - 1), WAR.ARTD * lv); t.t -= d; if (t.own) W.lost[t.own] += d; }
      t.hit = 1; W.ev.push({ k: 'shell', i: n.i, to: t.i, own: n.own, n: Math.round(d), tk: !!tk });
    }
    for (const g of W.G) g.p += dt / g.dur;
    // 道の 上で 出会ったら ぶつかって へる(戦車は 歩兵・騎兵の こうげきを 半分しか うけない)
    for (const g of W.G) if (g.n > 0 && !g.fly && g.own === 1) for (const h of W.G) if (h.n > 0 && h.own === 2 && !h.fly) {
      const a = g.path[g.leg], b = g.path[g.leg + 1]; if (h.path[h.leg] !== b || h.path[h.leg + 1] !== a || g.p + h.p < 1) continue;
      const eg = g.n * g.pw / VS(h.k, g.k), eh = h.n * h.pw / VS(g.k, h.k), m = Math.min(eg, eh), lg = g.n * m / eg, lh = h.n * m / eh;
      g.n -= lg; h.n -= lh; W.lost[1] += lg; W.lost[2] += lh; W.ev.push({ k: 'clash', a, b, p: Math.min(1, g.p), n: Math.round(lg + lh) });
    }
    for (const g of W.G) if (g.n > 0.5 && g.p >= 1) {
      const n = N[g.path[g.leg + 1]];
      if (n.own === g.own && g.leg + 2 < g.path.length) { g.leg++; setLeg(g); continue; }
      arrive(g, n); g.n = 0; g.done = true;
    }
    for (const g of W.G) if (g.n <= 0.5 && g.k && !g.done) { W.kill[g.own]++; W.ev.push({ k: 'kill', a: g.path[g.leg], b: g.path[g.leg + 1], p: Math.min(1, g.p), u: g.k, own: g.own }); }
    W.G = W.G.filter(g => g.n > 0.5);
    // (歩兵と いっしょに せめると、歩兵が たてに なって 兵器は 半分しか へらない)
    // 着いた 兵と 守りの たたかい: 歩兵から へって、歩兵が いなく なると 兵器が へる。ぜんぶ いなく なったら とれる
    for (const n of N) {
      for (const s of n.sg) {
        if (s.own === n.own) { land(n, s); s.n = 0; continue; }
        let d = Math.min(s.n, s.r * dt); const sh = s.k && n.sg.some(q => !q.k && q.own === s.own && q.n > 0.01) ? 2 : 1, f = sh * s.pw * W.rush() * (s.k === 'horse' && !n.own ? WAR.NEU : 1) / defOf(n);
        const gun = s.k === 'horse' && n.u.find(v => v.k === 'art'); // 騎兵は 歩兵を ぬけて まっすぐ 大砲へ
        if (gun) { const m = f * VS('horse', 'art'), u = Math.min(d, gun.hp / m); s.n -= u; d -= u; W.lost[s.own] += u; hurtU(n, gun, u * m); }
        if (n.t > 0.001) { const u = Math.min(d, n.t / f); n.t -= u * f; s.n -= u; d -= u; W.lost[s.own] += u; if (n.own) W.lost[n.own] += u * f; }
        while (d > 1e-6 && n.t <= 0.001 && n.u.length) { n.u.sort((a, b) => (b.k === 'tank') - (a.k === 'tank')); const v = n.u[0], m = f * VS(s.k, v.k), u = Math.min(d, v.hp / m); s.n -= u; d -= u; W.lost[s.own] += u; hurtU(n, v, u * m); }
        n.hit = 1; W.ev.push({ k: 'hit', i: n.i, own: s.own });
        if (s.k && s.n <= 0.01 && (n.t > 0.001 || n.u.length)) { W.kill[s.own]++; W.ev.push({ k: 'kill', i: n.i, u: s.k, own: s.own }); }
        if (n.t <= 0.001 && !n.u.length && s.n > 0.01) { take(n, s); s.n = 0; }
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
  // plan: 手うすな 街を ねらって、かてる 数だけ 近くの 街から まとめて 送る
  // o.w = 特別な 街を どれだけ ほしがるか / o.side = 'neu'(白い 街だけ) 'me'(あいての 街だけ) / o.ex = つかわない 街 / o.not = ねらわない 街 / o.low = 兵の 少ない 街を とくに ねらう
  const power = (m, n) => Math.floor(m.t / 2) + m.u.filter(u => UNIT[u.k].go).reduce((s, u) => s + u.hp * UNIT[u.k].pw * (u.k === 'horse' && !n.own ? WAR.NEU : 1) * (n.u.length ? 1 / VS(u.k, n.u[0].k) * VS('', n.u[0].k) : 1), 0);
  W.plan = (own, o = {}) => {
    let best = null; const w = o.w == null ? 0.5 : o.w;
    for (const n of N) {
      if (n.own === own || o.side === 'neu' && n.own || o.side === 'me' && n.own !== 3 - own || o.not === n.i) continue;
      if (o.only && !o.only.has(n.i)) continue;
      const src = N.filter(m => m.own === own && !(o.ex && o.ex.has(m.i)) && (m.t >= Math.max(6, (o.hold || 0) * 2) || m.u.some(u => UNIT[u.k].go)) && !(o.stay && m.cap && m.t < 34)).map(m => ({ m, i: m.i, r: !W.fx.fly && (has(m, 'heli') || m.sp === 'air') ? [m.i, n.i] : W.route(m.i, n.i, own) })).filter(m => m.r && m.r.length <= 4).sort((a, b) => a.r.length - b.r.length || b.m.t - a.m.t); if (!src.length) continue;
      const inc = W.G.filter(g => g.own === own && g.path[g.path.length - 1] === n.i).reduce((s, g) => s + g.n * g.pw + g.inf, 0) + n.sg.filter(s => s.own === own).reduce((s, g) => s + g.n * g.pw, 0);
      const need = ((n.t + W.uDef(n) + W.grow(n) * 3) * defOf(n) / W.rush() + 2) * (o.loose || 1) - inc; if (need <= 0) continue;
      let sum = 0; const use = []; for (const m of src) { sum += power(m.m, n); use.push(m.i); if (sum > need) break; }
      if (sum <= need) continue;
      const v = (WAR.GROW[n.s] * 10 + (n.own ? 4 : 0) + (n.cap || n.base ? (o.cap == null ? 30 : o.cap) : 0) + (n.sp ? 14 * w : 0) + (o.low && n.own && n.t < 10 ? 12 : 0)) / (need + 4); if (!best || v > best.v) best = { v, use, dst: n.i };
    }
    return best;
  };
  W.aim = (own, o) => {
    for (const m of N) if (m.own === own && has(m, 'horse')) { const t = m.nb.map(k => N[k]).find(n => n.own === 3 - own && has(n, 'art')); if (t) { W.send([m.i], t.i, own); return true; } } // 騎兵で 大砲を ねらう
    const best = W.plan(own, o); if (best) { W.send(best.use, best.dst, own); return true; }
    if (o && o.side) return false;
    const front = n => n.nb.some(k => N[k].own !== own), back = N.filter(n => n.own === own && n.t > 12 && !front(n)).sort((a, b) => b.t - a.t)[0];
    if (back) { const f = N.filter(n => n.own === own && front(n)).map(n => ({ n, r: W.route(back.i, n.i, own) })).filter(o => o.r).sort((a, b) => a.r.length - b.r.length)[0]; if (f) { W.send([back.i], f.n.i, own); return true; } }
    return false;
  };
  // 2か所から 同時に せめる
  W.pincer = own => {
    const op = 3 - own, def = n => n.t + W.uDef(n), L = []; // p=あいての 街へ、q=もう 1か所(あいてか 白い 街)へ
    for (const m of N) if (m.own === own && m.t >= 6) for (const k of m.nb) { const n = N[k]; if (n.own !== own && power(m, n) > def(n) * (n.own ? 0.5 : 0.8)) L.push({ m, t: n, v: (n.own === op ? 20 : 0) + power(m, n) - def(n) }); }
    L.sort((x, y) => y.v - x.v); const p = L.find(o => o.t.own === op), q = p && L.find(o => o.t !== p.t && o.m !== p.m); if (!q) return false;
    W.send([p.m.i], p.t.i, own); W.send([q.m.i], q.t.i, own); if (own === 2) W.es.two++; W.ev.push({ k: 'two', own, a: p.t.i, b: q.t.i }); return true;
  };
  // 札を いつ どこに つかうか(自動対戦の 自分と、てき)。つかったら true
  const dist = (from, to) => { const D = { [from]: 0 }, q = [from]; while (q.length) { const k = q.shift(); for (const m of N[k].nb) if (!(m in D)) { D[m] = D[k] + 1; q.push(m); } } return D[to] == null ? 9 : D[to]; };
  W.think = (k, own) => {
    if (W.cd[own] > 0 || !W.can(k)) return false;
    const op = 3 - own, goal = own === foe ? N.find(n => n.own === atk && n.base) || N.find(n => n.own === atk) : N[capI], mine = N.filter(n => n.own === own);
    const foeAdj = n => n.nb.filter(j => N[j].own === op).length, neuAdj = n => n.nb.filter(j => !N[j].own).length, front = mine.filter(n => foeAdj(n) + neuAdj(n) > 0);
    const near = n => goal ? -dist(n.i, goal.i) : 0, pick = (L, f) => L.slice().sort((a, b) => f(b) - f(a))[0];
    let n = null;
    if (k === 'tank') n = pick(front.length ? front : mine, m => m.t + near(m) * 4 + foeAdj(m) * 3);
    else if (k === 'horse') n = pick(front.length ? front : mine, m => m.nb.reduce((s, j) => s + (!N[j].own ? 12 - N[j].t : N[j].own === op && has(N[j], 'art') ? 30 : 0), 0) + near(m));
    else if (k === 'heli') n = pick(mine, m => m.t);
    else if (k === 'art') { const L = mine.filter(m => foeAdj(m)); n = L.length ? pick(L, m => m.nb.reduce((s, j) => s + (N[j].own === op ? N[j].t + W.uDef(N[j]) * 2 : 0), 0)) : pick(front, m => neuAdj(m)); }
    else if (k === 'medic') n = pick(front.length ? front : mine, m => foeAdj(m) * 5 + m.u.length * 3 + m.t * 0.1);
    else if (k === 'supply') n = pick(mine, m => m.nb.filter(j => N[j].own === own).length * 2 - foeAdj(m) * 3 + (m.sp === 'fac' ? 3 : 0));
    else if (k === 'eng') n = pick(mine.filter(m => !m.fort && foeAdj(m)), m => (m.base || m.cap || m.sp ? 10 : 0) + foeAdj(m));
    else if (k === 'missile') { const t = goal && goal.own === op && goal.nb.some(j => N[j].own === own) && goal.t > 14 ? goal : pick(N.filter(m => m.own === op && m.nb.some(j => N[j].own === own)), m => m.t + W.uDef(m)); return !!t && t.t + W.uDef(t) > 16 && W.card(k, own, t.i); }
    return !!n && W.card(k, own, n.i);
  };
  W.random = own => { const s = N.filter(n => n.own === own && (n.t >= 2 || n.u.some(u => UNIT[u.k].go))); if (!s.length) return; const a = s[Math.floor(rnd() * s.length)]; W.send([a.i], a.nb[Math.floor(rnd() * a.nb.length)], own); };
  // 大国の 札: 1.5びょう前に ねらう 街が わかる(兵を 外へ 送れば よけられる)
  let bossT = BOSS.first, bossN = 0;
  const bossCard = dt => {
    if (!opt.boss || bossN >= BOSS.max[opt.boss] - ((opt.hurt || 0) > 0.3 ? 1 : 0) || (bossT -= dt) > 0) return; const own = N.filter(n => n.own === 1); if (!own.length) return;
    const heli = opt.boss === 2 && bossN % 2 === 1 && W.can('heli'), warn = BOSS.warn * (opt.ease ? 1.7 : 1); let m = null;
    if (heli) { const s = N.filter(n => n.own === 2 && n.t > 14).sort((a, b) => b.t - a.t)[0], t = own.slice().sort((a, b) => a.t - b.t)[0]; if (s) m = { k: 'heli', src: s.i, i: t.i }; }
    else if (W.can('art')) { const t = own.slice().sort((a, b) => b.t - a.t)[0]; if (t.t >= 14) m = { k: 'art', i: t.i }; }
    if (!m) { bossT = 3; return; } bossN++; bossT = BOSS.every[opt.boss] * (opt.ease ? 1.3 : 1); Object.assign(m, { own: 2, t: warn }); W.M.push(m); W.ev.push({ k: 'warn', i: m.i, c: m.k });
  };
  // てきの 動き: 白い 街も とりに 行く(陣とり)・手うすな 街を 横から・ときどき 2か所から 同時に。性格で ちがう
  //   🔥どんどん: あいての 街を どんどん せめる / 🐢こもる: 白い 街を ひろげて 首都は かたく、後半に おしよせる / 👀手うす: 兵の 少ない 街を すぐ つき、2か所から はさむ
  const L = opt.lvl || 0, eu = (opt.eu || []).filter(k => W.can(k));
  let next = 2.5 - L * 0.3, peek = 6, depT = 12 - L;
  W.enemy = dt => {
    bossCard(dt);
    if (eu.length && (depT -= dt) <= 0) { if (W.think(eu[0], 2)) { eu.shift(); depT = (12 - L * 2) * (opt.ease ? 1.3 : 1); } else depT = 1; } // てきの 兵器は すこしずつ 出てくる
    if (pers === 'sly' && (peek -= dt) < 0) { // からに なった 街を すぐ ねらう
      peek = (2.6 - 0.4 * L) * (opt.ease ? 1.6 : 1); const t = N.filter(n => n.own === 1 && n.t + W.uDef(n) < 8 && !W.G.some(g => g.own === 2 && g.path[g.path.length - 1] === n.i)).sort((a, b) => a.t - b.t);
      for (const n of t) { const s = n.nb.map(k => N[k]).filter(m => m.own === 2 && Math.floor(m.t / 2) > n.t + W.uDef(n) + 3).sort((a, b) => b.t - a.t)[0]; if (s) { W.send([s.i], n.i, 2); break; } }
    }
    next -= dt; if (next > 0) return;
    next = (5.6 - 0.95 * L) * (opt.ease ? EASE.slow : 1) * ({ rush: 0.75, keep: 1.05, sly: 1 }[pers] || 1) * (0.8 + rnd() * 0.4);
    const keep = pers === 'keep', late = W.T > 45 || W.count(0) === 0 && W.T > 30, neuLeft = N.some(n => !n.own), go = (side, o) => W.aim(2, Object.assign({ side, w: L > 1 ? 1 : 0.4 }, o));
    // 2か所から 同時に(👀は よく、🔥は ときどき)
    if ((pers === 'sly' || pers === 'rush' || L >= 0.6) && W.T > 8 && rnd() < (pers === 'sly' ? 0.6 : pers === 'rush' ? 0.25 : 0.12) + 0.08 * L && W.pincer(2)) return;
    if (pers === 'rush') { if (go('me', { cap: 40 }) || neuLeft && go('neu')) return; } // 🔥 自分の 街へ まっすぐ
    else if (keep && !late) { if (neuLeft && go('neu', { stay: true })) return; if (rnd() < 0.5) W.aim(2, { side: 'neu', stay: true, loose: 0.8 }); return; } // 🐢 前半は 白い 街だけ。首都は かたく
    else if (keep) { if (go('me', { stay: false, cap: 40 }) || go('me', { loose: 0.8 })) return; } // 🐢 後半に いっきに おしよせる
    else if (pers === 'sly') { if (go('me', { low: true }) && rnd() < 0.7) return; if (neuLeft && go('neu')) return; } // 👀 兵の 少ない 街を つく
    else { if (neuLeft && rnd() < 0.75 && go('neu')) return; if (go('me')) return; if (neuLeft && go('neu')) return; }
    if (!W.aim(2, { w: 0.4, stay: keep && !late }) && rnd() < 0.3) W.random(2);
  };
  return W;
}
// 「やさしい」: 自分の 始めの 兵が 多い・白い 街の 兵が 少ない・てきが ゆっくり
const EASE = { adv: 1.25, slow: 1.7, grow: 0.8 };
// この国の バトルの むずかしさ(てきの かしこさ・始めの 街の 数・自分の 始めの 兵)
// おなじ 国に 3回 つづけて 負けたら、おうえんの 兵が すこしずつ ふえる(行きどまりに ならない ように)
const helpOf = (c, defend) => defend ? 0 : clamp((((G().fail || {})[c] || 0) - 2) * 0.15, 0, 3);
function warSetup(c, f, defend) {
  const g = G(), h = defend ? 0 : g.hurt[c] || 0, r = myValue() / Math.max(1, f.V), t = BY[f.owner].tier;
  const lvl = clamp([0, 0.8, 1.4][t - 1] + (BY[c].rank > 0.6 ? 0.3 : 0) - helpOf(c, defend) * 0.8 + [-0.5, 0.1, 0.8][g.diff] + Math.min(0.8, myCount() / 75) - h * 1.5, 0, 3);
  const n = myCount(); // 新しい ことは すこしずつ: 2か国めから 特別な 街、5か国から 性格、8か国から 天気(wxOf)
  const eu = defend ? ['tank'] : n < 3 ? [] : t === 3 ? ['tank', 'art', 'heli', 'tank'] : t === 2 ? ['tank', 'art'] : lvl < 0.7 ? ['tank'] : ['tank', 'art'];
  eu.length = Math.max(0, eu.length - Math.floor(helpOf(c, defend) / 0.3) - (g.diff === 0 && t > 1 ? 1 : 0)); // 負けが つづくと てきの 兵器も へる
  const no = (WXFX[(wxOf(c) || {}).k] || {}).no || [];
  return { c, lvl, eu: eu.filter(k => !no.includes(k)), ulv: Object.assign({}, g.lv), elv: 1 + Math.floor(lvl / 1.3), noSpot: n < 2, pers: n < 5 ? '' : defend ? 'rush' : persOf(c), wx: (wxOf(c) || {}).k, ease: g.diff === 0, hurt: h, boss: !defend && t >= 2 && f.owner === c ? t - 1 : 0, more: defend ? 1 : t >= 2 ? 1 : 0, defend, defMul: f.defMul || 1, adv: clamp(Math.pow(r, 0.2), 0.85, 1.25) * (1 + h * 0.6) + helpOf(c, defend) }; // h: まえに 負けた 国は てきが へっている(つづけて 負けても いつかは かてる)
}
