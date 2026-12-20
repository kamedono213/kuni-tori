// ---------- ユニット・軍の強さ・自動バトルの しくみ(画面を使わない部分。tools/simtest.js でも動かす)
const UNITS = {
  inf: { name: '歩兵', icon: '🪖', cost: 10, hp: 10, dmg: 2, cd: 1.0, range: 110, spd: 30, note: '大砲に つよい。やすい' },
  tank: { name: '戦車', icon: '🛡️', cost: 45, hp: 52, dmg: 11, cd: 1.6, range: 150, spd: 22, armor: 0.5, note: '歩兵に つよい。かたい' },
  art: { name: '大砲', icon: '💥', cost: 70, hp: 24, dmg: 15, cd: 2.6, range: 330, spd: 13, splash: 46, note: '戦車に つよい。遠くから' },
  heli: { name: 'ヘリ', icon: '🚁', cost: 110, hp: 90, dmg: 14, cd: 0.7, range: 190, spd: 42, air: true, note: '戦車に つよい。空を とぶ' },
  jet: { name: '戦闘機', icon: '✈️', cost: 90, hp: 60, dmg: 10, cd: 0.8, range: 240, spd: 60, air: true, note: 'ヘリに とても つよい' },
  elite: { name: 'エリート兵', icon: '⭐', cost: 30, hp: 26, dmg: 5.5, cd: 0.9, range: 130, spd: 32, nobuy: true, note: '大国から きた ほりょ。つよい' },
};
const UT = ['inf', 'tank', 'art', 'heli', 'jet', 'elite'];
const BUY = UT.filter(t => !UNITS[t].nobuy);
// あいしょう(じゃんけん): こうげきする 側 → あいて → ダメージの 倍率
const STRONG = { inf: { art: 2 }, elite: { art: 2 }, tank: { inf: 2, elite: 1.5 }, art: { tank: 2 }, heli: { tank: 2 }, jet: { heli: 3 } };
const vsOf = t => Object.keys(STRONG[t] || {}).filter(k => k !== 'elite');
const counterOf = t => BUY.filter(a => (STRONG[a] || {})[t] >= 2);
const HPX = 1.7;      // 体力の 倍率(1戦が 15〜30秒に なるように 合わせた。tools/simtest.js)
const TMAX = 32;      // これを こえたら、のこった 強さで 勝ち負けを 決める
const lvMult = lv => 1 + 0.25 * ((lv || 1) - 1);
const armyValue = (army, lv) => UT.reduce((s, t) => s + (army[t] || 0) * UNITS[t].cost * lvMult(lv && lv[t]), 0);
const armyCount = army => UT.reduce((s, t) => s + (army[t] || 0), 0);
const upCost = (t, lv) => Math.round(UNITS[t].cost * 9 * lv * (1 + lv * 0.3));

// てきの 軍: せめる国の 広さ・もちぬしの 強さ・むずかしさ・すすみぐあい で 決まる
// 大国は、自分の 軍の 強さ(さいごの バトルの あとの いちばん強い時 peak)に 合わせて 強くなる: いつでも「ちゃんと 強い」
function enemyPower(target, owner, diffMul, owned, hurt, peak) {
  const t = BY[target], o = BY[owner] || t, tier = o.tier;
  let V = (35 + 320 * Math.pow(t.rank, 1.6)) * [1, 2.2, 3.6][tier - 1] + [0, 150, 500][tier - 1];
  V *= diffMul * (1 + 0.06 * owned);
  const Vb = V * (1 - (hurt || 0)); // ほうびは この 強さで 決める(大国の ほうびが ふくらみすぎない ように)
  if (tier >= 2) V = Math.max(V, (peak || 0) * [0, 0.6, 0.85][tier - 1] * (0.55 + 0.45 * t.rank) * Math.sqrt(diffMul));
  V *= 1 - (hurt || 0);
  const L = Math.min(8, tier + Math.floor(owned / 50));
  return { V, Vb, L, tier };
}
function enemyArmy(p) {
  const { V, L } = p, army = {}, lv = {}; UT.forEach(t => { army[t] = 0; lv[t] = L; });
  const share = V < 90 ? { inf: 1 } : V < 500 ? { inf: 0.55, tank: 0.3, art: 0.15 } : { inf: 0.42, tank: 0.27, art: 0.12, heli: 0.11, jet: 0.08 };
  for (const t in share) army[t] = Math.round(V * share[t] / (UNITS[t].cost * lvMult(L)));
  if (armyCount(army) < 1) army.inf = 1;
  return { army, lv };
}

// 自動バトル。left = 自分、right = てき。{ army, lv }
const MAXSPR = 26;
function makeBattle(left, right, rnd = Math.random, opt = {}) {
  const W = 800, sp = [];
  const addSide = (side, s, x0 = 0, mul = 1) => {
    const N = armyCount(side.army), g = Math.max(1, Math.ceil(N / MAXSPR));
    for (const t of UT) {
      let n = side.army[t] || 0; const u = UNITS[t], m = lvMult(side.lv[t]);
      while (n > 0) {
        const k = Math.min(g, n); n -= k;
        const band = { art: [20, 90], tank: [100, 170], inf: [150, 240], elite: [150, 240], heli: [70, 200], jet: [40, 160] }[t];
        const bx = band[0] + rnd() * (band[1] - band[0]);
        const hm = s ? opt.defMul || right.defMul || 1 : 1; // 地形で てきの 守りが 少し つよい
        sp.push({ s, t, k, g, hp: u.hp * HPX * m * k * hm * mul, max: u.hp * HPX * m * k * hm * mul, dmg: u.dmg * m * k * mul, x: s ? W - bx : bx - x0, y: u.air ? 95 + rnd() * 70 : 215 + rnd() * 150, cd: 0.3 + rnd() * 1.2, alive: true, dieT: 0, hit: 0, fire: 0 });
      }
    }
  };
  addSide(left, 0); addSide(right, 1);
  const B = { W, sp, shots: [], booms: [], t: 0, end: null, onShot: null, onBoom: null };
  B.step = dt => {
    if (B.end) return;
    B.t += dt;
    for (const a of sp) {
      if (!a.alive) { a.dieT += dt; continue; }
      a.hit = Math.max(0, a.hit - dt); a.fire = Math.max(0, a.fire - dt);
      const u = UNITS[a.t], dir = a.s ? -1 : 1;
      let best = null, bd = Infinity;
      for (const b of sp) if (b.alive && b.s !== a.s) { const d = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) * 0.3; if (d < bd) { bd = d; best = b; } }
      if (!best) continue;
      const dx = Math.abs(best.x - a.x);
      if (dx > u.range) { a.x += dir * u.spd * dt; continue; }
      a.cd -= dt;
      if (a.cd <= 0) {
        a.cd = u.cd * (0.85 + rnd() * 0.3); a.fire = 0.12;
        const dist = Math.hypot(best.x - a.x, best.y - a.y);
        B.shots.push({ a, b: best, x0: a.x + dir * 14, y0: a.y - (u.air ? 0 : 12), x1: best.x, y1: best.y - 8, t: 0, T: a.t === 'art' ? 0.9 : Math.max(0.08, dist / 750), art: a.t === 'art', dmg: a.dmg, from: a.t, s: a.s });
        if (B.onShot) B.onShot(a.t);
      }
    }
    for (const sh of B.shots) {
      sh.t += dt;
      if (sh.t < sh.T || sh.done) continue;
      sh.done = true;
      const hitOne = (b, mul) => {
        if (!b.alive) return;
        let d = sh.dmg * mul * (B.t > 14 ? 1 + (B.t - 14) * 0.18 : 1); // 長引いたら だんだん 決着を つける
        if (b.t === 'tank' && sh.from === 'inf') d *= UNITS.tank.armor;
        d *= (STRONG[sh.from] || {})[b.t] || 1; if (sh.from === 'jet' && !UNITS[b.t].air) d *= 0.6;
        b.hp -= d; b.hit = 0.15;
        if (b.hp <= 0) { b.alive = false; b.hp = 0; }
      };
      if (sh.art) {
        for (const b of sp) if (b.alive && b.s !== sh.s && !UNITS[b.t].air && Math.hypot(b.x - sh.x1, b.y - sh.y1) < UNITS.art.splash) hitOne(b, b === sh.b ? 1 : 0.6);
        B.booms.push({ x: sh.x1, y: sh.y1, t: 0, big: true }); if (B.onBoom) B.onBoom(true);
      } else {
        if (sh.b.alive) hitOne(sh.b, 1);
        if (rnd() < 0.3) B.booms.push({ x: sh.x1 + (rnd() - 0.5) * 10, y: sh.y1, t: 0, big: false });
      }
    }
    B.shots = B.shots.filter(s => !s.done);
    for (const b of B.booms) b.t += dt;
    B.booms = B.booms.filter(b => b.t < 0.6);
    const alive = [0, 1].map(s => sp.some(a => a.alive && a.s === s));
    if (!alive[0] || !alive[1]) B.end = { win: alive[0] && !alive[1] };
    else if (B.t >= TMAX) { const f = B.frac(); B.end = { win: f[0] > f[1], time: true }; }
  };
  // ひっさつ(1回だけ): くうしゅう = てきが いちばん あつまっている 所を まとめて こうげき / えんぐん = なかまが かけつける
  B.special = kind => {
    if (kind === 'air') {
      const en = sp.filter(a => a.alive && a.s === 1 && !UNITS[a.t].air); if (!en.length) return;
      let best = en[0].x, bn = 0; for (const a of en) { const n = en.filter(b => Math.abs(b.x - a.x) < 110).length; if (n > bn) { bn = n; best = a.x; } }
      for (const a of en) if (Math.abs(a.x - best) < 110) { a.hp -= a.max * 0.5; a.hit = 0.3; if (a.hp <= 0) { a.alive = false; a.hp = 0; } }
      for (let i = 0; i < 6; i++) B.booms.push({ x: best - 100 + i * 40, y: 240 + (i % 3) * 40, t: 0, big: true });
      B.air = { x: best, t: 0 }; if (B.onBoom) B.onBoom(true);
    } else { addSide({ army: Object.fromEntries(UT.map(t => [t, Math.ceil((left.army[t] || 0) * 0.3)])), lv: left.lv }, 0, 60); B.help = { t: 0 }; }
  };
  // のこった 強さの わりあい(0〜1)
  B.frac = () => [0, 1].map(s => { let h = 0, m = 0; for (const a of sp) if (a.s === s) { const c = UNITS[a.t].cost * a.k; h += c * a.hp / a.max; m += c; } return m ? h / m : 0; });
  // たおれた 数(種類ごと)
  B.dead = s => { const d = {}; UT.forEach(t => { d[t] = 0; }); for (const a of sp) if (a.s === s) d[a.t] += a.alive ? Math.floor(a.k * (1 - a.hp / a.max)) : a.k; return d; };
  return B;
}
// 画面なしで 最後まで 動かす(勝てそうか の 目安・テスト用)
function simBattle(left, right, rnd) { const B = makeBattle(left, right, rnd); while (!B.end) B.step(1 / 20); return { win: B.end.win, t: B.t, frac: B.frac(), deadL: B.dead(0), deadR: B.dead(1) }; }
