// ---------- ユニット・軍の強さ・バトルの しくみ(画面を使わない部分。tools/simtest.js でも 動かす)
// バトルは「横から 出撃させる リアルタイム型」: 左が 自分の 陣地(じんち)、右が てきの 陣地。
// 時間で たまる ⚡(出撃ポイント)を 使って ユニットを 出す。てきの 陣地を こわしたら 勝ち。
// cls: light=兵 / veh=車 / art=大砲 / air=空 / sea=船。 vs: あいての cls(または base=陣地)への ダメージの 倍率
const UNITS = {
  inf: { name: '歩兵', cls: 'light', cost: 10, hp: 10, dmg: 2, cd: 1.0, range: 90, spd: 28, vs: { art: 2 }, note: 'やすい。大砲に つよい' },
  horse: { name: '騎兵', cls: 'light', cost: 16, hp: 14, dmg: 3, cd: 0.9, range: 45, spd: 55, vs: { art: 2.5 }, note: 'とても はやい。大砲に つよい' },
  tank: { name: '戦車', cls: 'veh', cost: 45, hp: 52, dmg: 11, cd: 1.6, range: 140, spd: 22, vs: { light: 2 }, note: '兵に つよい。かたい' },
  art: { name: '大砲', cls: 'art', cost: 70, hp: 24, dmg: 15, cd: 2.6, range: 320, spd: 13, splash: 46, vs: { veh: 2 }, note: '戦車に つよい。とおくから' },
  bike: { name: 'バイク兵', cls: 'veh', cost: 30, hp: 22, dmg: 5, cd: 0.6, range: 80, spd: 62, vs: { light: 1.5 }, note: 'はやい。兵に つよい' },
  heli: { name: 'ヘリ', cls: 'air', cost: 110, hp: 90, dmg: 14, cd: 0.7, range: 180, spd: 40, vs: { veh: 2 }, note: '戦車に つよい。空を とぶ' },
  medic: { name: '救急車', cls: 'veh', cost: 50, hp: 40, dmg: 0, cd: 1.5, range: 150, spd: 26, heal: 5, note: 'なかまの けがを なおす' },
  sniper: { name: '狙撃兵', cls: 'light', cost: 28, hp: 8, dmg: 9, cd: 2.2, range: 340, spd: 20, vs: { light: 2.5 }, note: 'とおくから 兵を ねらう' },
  apc: { name: '装甲車', cls: 'veh', cost: 55, hp: 70, dmg: 7, cd: 0.8, range: 110, spd: 36, vs: { light: 2 }, note: 'かたくて はやい。兵に つよい' },
  jet: { name: '戦闘機', cls: 'air', cost: 90, hp: 60, dmg: 10, cd: 0.8, range: 220, spd: 60, vs: { air: 3 }, gnd: 0.6, note: '空の てきに とても つよい' },
  drone: { name: 'ドローン', cls: 'air', cost: 20, hp: 12, dmg: 3, cd: 0.7, range: 90, spd: 50, vs: { light: 1.5 }, note: 'やすい。空から 兵を ねらう' },
  guard: { name: '重装兵', cls: 'light', cost: 40, hp: 70, dmg: 3, cd: 1.0, range: 50, spd: 22, note: 'とても かたい。まえで まもる' },
  missile: { name: 'ミサイル', cls: 'air', cost: 35, hp: 10, dmg: 45, cd: 1, range: 24, spd: 150, boom: 70, vs: { air: 3 }, note: 'とんでいって ドカン!空に つよい' },
  supply: { name: '補給車', cls: 'veh', cost: 60, hp: 45, dmg: 0, cd: 1, range: 60, spd: 14, energy: 0.25, note: 'いるあいだ ⚡が はやく たまる' },
  trans: { name: '輸送ヘリ', cls: 'air', cost: 90, hp: 80, dmg: 0, cd: 1, range: 200, spd: 45, drop: 5, note: '歩兵を 5にん はこんで くる' },
  panjan: { name: 'ころがり ばくだん', cls: 'veh', cost: 40, hp: 30, dmg: 60, cd: 1, range: 20, spd: 70, boom: 70, vs: { base: 3 }, note: 'ころがって ドカン!陣地に つよい' },
  eng: { name: '工兵車', cls: 'veh', cost: 60, hp: 80, dmg: 8, cd: 1.2, range: 50, spd: 24, vs: { base: 4 }, note: '陣地を こわすのが とくい' },
  bomber: { name: 'ステルス爆撃機', cls: 'air', cost: 220, hp: 200, dmg: 40, cd: 1.3, range: 40, spd: 42, splash: 60, bomb: true, vs: { base: 2 }, note: 'さいきょう。上から ばくだんを おとす' },
  heavy: { name: '重戦車', cls: 'veh', cost: 160, hp: 240, dmg: 30, cd: 2.2, range: 160, spd: 14, vs: { light: 2, veh: 1.5 }, note: 'とても かたくて つよい。おそい' },
  ship: { name: '戦艦', cls: 'sea', cost: 120, hp: 150, dmg: 20, cd: 2, range: 400, spd: 12, splash: 30, vs: { light: 1.5, veh: 1.5 }, note: '海の ある バトルだけ。とおくから うつ' },
  sub: { name: '潜水艦', cls: 'sea', cost: 100, hp: 110, dmg: 30, cd: 2, range: 170, spd: 18, vs: { sea: 3, base: 2 }, note: '海の バトルだけ。船に とても つよい' },
  goei: { name: '護衛艦', cls: 'sea', cost: 130, hp: 160, dmg: 12, cd: 0.6, range: 320, spd: 14, vs: { air: 3 }, gnd: 0.5, note: '海の バトルだけ。空に つよい' },
  carrier: { name: '空母', cls: 'sea', cost: 300, hp: 420, dmg: 0, cd: 7, range: 100, spd: 8, spawn: 'jet', note: '海の バトルだけ。戦闘機を 出しつづける' },
  elite: { name: 'エリート兵', cls: 'light', cost: 30, hp: 26, dmg: 5.5, cd: 0.9, range: 110, spd: 32, vs: { art: 2 }, nobuy: true, note: '大国から きた ほりょ。つよい' },
};
const UT = Object.keys(UNITS);
const BUY = UT.filter(t => !UNITS[t].nobuy);
const SEA_U = new Set(UT.filter(t => UNITS[t].cls === 'sea'));
// やとえる ように なる 条件: n=とった国の数 / sea=船で 上陸した回数 / big=大国に 勝った回数 / cont=せいはした 大陸の数
const UNLOCK = { inf: { n: 0 }, tank: { n: 0 }, horse: { n: 3 }, art: { n: 5 }, bike: { n: 8 }, heli: { n: 10 }, medic: { n: 13 }, sniper: { n: 16 }, apc: { n: 20 }, jet: { n: 25 }, drone: { n: 30 }, guard: { n: 35 }, missile: { n: 40 }, supply: { n: 50 }, trans: { n: 60 }, panjan: { n: 70 }, eng: { n: 85 }, bomber: { n: 100 }, ship: { sea: 1 }, sub: { sea: 4 }, goei: { sea: 8 }, heavy: { big: 1 }, carrier: { cont: 1 } };
const unlockText = t => { const u = UNLOCK[t]; return u.n != null ? `国を ${u.n}こ とる` : u.sea ? `船で ${u.sea}回 上陸する` : u.big ? '大国に 勝つ' : '大陸を 1つ ぜんぶ とる'; };
const vsOf = t => Object.keys(UNITS[t].vs || {}).filter(k => k !== 'base' && UNITS[t].vs[k] >= 2);
const counterOf = t => BUY.filter(a => ((UNITS[a].vs || {})[UNITS[t].cls] || 0) >= 2);
const HPX = 1.7;      // 体力の 倍率
const TMAX = 60;      // これを こえたら、陣地と のこった 強さで 勝ち負けを 決める
const lvMult = lv => 1 + 0.25 * ((lv || 1) - 1);
const armyValue = (army, lv) => UT.reduce((s, t) => s + (army[t] || 0) * UNITS[t].cost * lvMult(lv && lv[t]), 0);
const armyCount = army => UT.reduce((s, t) => s + (army[t] || 0), 0);
const upCost = (t, lv) => Math.round(UNITS[t].cost * 9 * lv * (1 + lv * 0.3));

// てきの 軍: せめる国の 広さ・もちぬしの 強さ・むずかしさ・すすみぐあい で 決まる
// 大国は、自分の 軍の 強さ(さいごの バトルの あとの 強さ peak)に 合わせて 強くなる
function enemyPower(target, owner, diffMul, owned, hurt, peak) {
  const t = BY[target], o = BY[owner] || t, tier = o.tier;
  let V = (35 + 320 * Math.pow(t.rank, 1.6)) * [1, 2.2, 3.6][tier - 1] + [0, 150, 500][tier - 1];
  V *= diffMul * (1 + 0.06 * owned);
  const Vb = V * (1 - (hurt || 0)); // ほうびは この 強さで 決める
  if (tier >= 2) V = Math.max(V, (peak || 0) * [0, 0.6, 0.85][tier - 1] * (0.55 + 0.45 * t.rank) * Math.sqrt(diffMul));
  V *= 1 - (hurt || 0);
  const L = Math.min(8, tier + Math.floor(owned / 50));
  return { V, Vb, L, tier, target, coast: !!t.coast };
}
// 国ごとに きまった 顔ぶれ(国の 名前から 決める。同じ 国は いつも 同じ)
function enemyRoster(p) {
  const { V, target, coast } = p, pool = ['horse'];
  if (V >= 90) pool.push('tank', 'art', 'bike');
  if (V >= 300) pool.push('apc', 'sniper', 'drone', 'heli', 'medic');
  if (V >= 800) pool.push('jet', 'guard', 'eng', 'missile');
  if (V >= 2000) pool.push('heavy', 'supply', 'trans', 'bomber', 'panjan');
  if (coast && V >= 300) pool.push('ship', 'sub');
  if (coast && V >= 800) pool.push('goei');
  if (coast && V >= 3000) pool.push('carrier');
  let h = 7; for (const ch of String(target || 'xx')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; };
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const n = V < 90 ? 1 : V < 500 ? 3 : V < 2000 ? 4 : 6;
  return ['inf'].concat(pool.slice(0, n));
}
function enemyArmy(p) {
  const { V, L } = p, army = {}, lv = {}; UT.forEach(t => { army[t] = 0; lv[t] = L; });
  const ro = enemyRoster(p), rest = ro.length - 1;
  for (const t of ro) { const sh = t === 'inf' ? (rest ? 0.4 : 1) : 0.6 / rest; army[t] = Math.round(V * sh / (UNITS[t].cost * lvMult(L))); }
  if (armyCount(army) < 1) army.inf = 1;
  return { army, lv };
}

// ---------- バトル
// left = 自分 { army, lv, deck }、right = てき { army, lv, tier, need, defMul }。opt = { coast, auto }
const LANE = { W: 800, X0: 58, X1: 742 };
const MAXON = 34; // 1つの 側で 同時に 出られる かず
// 出撃に 使える ユニット(8つまで)。自分は 出撃枠(deck)を 先に、のこりは 強い じゅんに
function slotsOf(src, coast) {
  const ok = t => (src.army[t] || 0) > 0 && !(SEA_U.has(t) && !coast);
  const d = (src.deck || []).filter(ok);
  const rest = UT.filter(t => ok(t) && !d.includes(t)).sort((a, b) => src.army[b] * UNITS[b].cost - src.army[a] * UNITS[a].cost);
  return d.concat(rest).slice(0, 8);
}
function makeBattle(left, right, rnd = Math.random, opt = {}) {
  const coast = !!opt.coast;
  const ok = t => !(SEA_U.has(t) && !coast);
  const sideOf = (s, src) => {
    const types = s ? UT.filter(t => src.army[t] > 0 && ok(t)) : slotsOf(src, coast);
    const stock = {}; UT.forEach(t => { stock[t] = types.includes(t) ? src.army[t] || 0 : 0; });
    let cnt = 0, val = 0, hpS = 0;
    for (const t of types) { const n = stock[t]; cnt += n; val += n * UNITS[t].cost; hpS += n * UNITS[t].hp * HPX * lvMult(src.lv[t]); }
    const g = Math.max(1, Math.ceil(cnt / 40));
    const R = Math.max(8, val / 30);
    const tierM = s ? [1, 1, 1.4, 1.8][src.tier || 1] * ((src.need || 1) > 1 ? 1.2 : 1) * (src.defMul || 1) : 1;
    const bhp = Math.max(s ? 170 : 170, 0.4 * hpS) * tierM;
    return { s, src, types, stock, g, R, en: R * 3, cap: R * 10 + 60, cdl: {}, base: bhp, baseMax: bhp, val0: val, dead: Object.fromEntries(UT.map(t => [t, 0])), sent: 0 };
  };
  const SD = [sideOf(0, left), sideOf(1, right)];
  const sp = [];
  const B = { W: LANE.W, sp, SD, shots: [], booms: [], t: 0, end: null, onShot: null, onBoom: null, onDeploy: null, coast };
  const cdOf = t => 0.8 + UNITS[t].cost / 50;
  const ecost = (S, t) => UNITS[t].cost * Math.min(S.g, Math.max(1, S.stock[t]));
  B.cdOf = cdOf;
  B.canUse = (s, t) => SD[s].stock[t] > 0 && !(SD[s].noAir && UNITS[t].cls === 'air') && !(SEA_U.has(t) && !B.coast);
  B.ecost = (s, t) => ecost(SD[s], t);
  B.canDeploy = (s, t) => { const S = SD[s]; return !B.end && S.stock[t] > 0 && ok(t) && !(S.noAir && UNITS[t].cls === 'air') && !(SEA_U.has(t) && !B.coast) && S.en >= ecost(S, t) && !(S.cdl[t] > 0) && sp.filter(a => a.alive && a.s === s).length < MAXON; };
  const spawn = (s, t, k, x, bonus) => {
    const S = SD[s], u = UNITS[t], m = lvMult(S.src.lv[t]), hm = s ? S.src.defMul || 1 : 1;
    const y = u.cls === 'air' ? 95 + rnd() * 70 : u.cls === 'sea' ? 352 + rnd() * 26 : 225 + rnd() * 105;
    const a = { s, t, k, hp: u.hp * HPX * m * k * hm, max: u.hp * HPX * m * k * hm, dmg: u.dmg * m * k, x, y, cd: 0.2 + rnd() * 0.6, alive: true, dieT: 0, hit: 0, fire: 0, bonus: !!bonus };
    sp.push(a); return a;
  };
  B.deploy = (s, t) => {
    if (!B.canDeploy(s, t)) return false;
    const S = SD[s], k = Math.min(S.g, S.stock[t]);
    S.en -= ecost(S, t); S.stock[t] -= k; S.cdl[t] = cdOf(t); S.sent++;
    spawn(s, t, k, s ? LANE.X1 - 10 : LANE.X0 + 10);
    if (B.onDeploy) B.onDeploy(s, t);
    return true;
  };
  // てき(と「おまかせ」)の えらびかた: あいての まえに いる ユニットに つよい ものを えらぶ。なければ 強さの わりあいで
  B.ai = s => {
    const S = SD[s], foeFront = sp.filter(a => a.alive && a.s !== s).sort((a, b) => s ? a.x - b.x : b.x - a.x)[0];
    let cands = S.types.filter(t => S.stock[t] > 0 && !(S.cdl[t] > 0) && !(S.noAir && UNITS[t].cls === 'air') && !(SEA_U.has(t) && !B.coast));
    if (!cands.length) return;
    if (foeFront && rnd() < 0.6) { const c = cands.filter(t => ((UNITS[t].vs || {})[UNITS[foeFront.t].cls] || 0) >= 2); if (c.length) cands = c; }
    let tot = 0; const w = cands.map(t => { const v = S.stock[t] * UNITS[t].cost; tot += v; return v; });
    let r = rnd() * tot, pick = cands[0]; for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) { pick = cands[i]; break; } }
    if (S.en >= ecost(S, pick)) B.deploy(s, pick);
  };
  const hurtA = (b, d) => { if (!b.alive) return; b.hp -= d; b.hit = 0.15; if (b.hp <= 0) { b.alive = false; b.hp = 0; if (!b.bonus) SD[b.s].dead[b.t] += b.k; } };
  const mulOf = (ft, b) => {
    const u = UNITS[ft], cls = UNITS[b.t].cls;
    let m = (u.vs || {})[cls] || 1;
    if (cls === 'air' && !(u.vs || {}).air) m *= u.cls === 'art' ? 0 : u.cls === 'air' ? 1 : 0.5;
    if (cls !== 'air' && u.gnd) m *= u.gnd;
    if (b.t === 'guard') m *= 0.6;
    if (cls === 'veh' && u.cls === 'light' && !(u.vs || {}).veh) m *= 0.6; // 車は 兵の 鉄砲に つよい
    return m;
  };
  const ramp = () => B.t > 40 ? 1 + (B.t - 40) * 0.15 : 1;
  const hitBase = (s, d) => { const S = SD[1 - s]; S.base = Math.max(0, S.base - d * ramp()); S.hitT = 0.2; };
  const blast = (a, x, y, r) => {
    const u = UNITS[a.t], airOk = u.cls === 'air' && !u.bomb;
    for (const b of sp) if (b.alive && b.s !== a.s && Math.abs(b.x - x) < r && (airOk || UNITS[b.t].cls !== 'air')) hurtA(b, a.dmg * mulOf(a.t, b) * ramp());
    B.booms.push({ x, y, t: 0, big: true }); if (B.onBoom) B.onBoom(true);
  };
  B.step = dt => {
    if (B.end) return;
    B.t += dt;
    for (const S of SD) {
      const sup = sp.filter(a => a.alive && a.s === S.s && UNITS[a.t].energy).length;
      S.en = Math.min(S.cap, S.en + S.R * (1 + Math.min(1, sup * 0.25)) * dt * (S.wx || 1));
      for (const t in S.cdl) S.cdl[t] -= dt;
      S.hitT = Math.max(0, (S.hitT || 0) - dt);
    }
    B.aiT = (B.aiT || 0) - dt;
    if (B.aiT <= 0) { B.aiT = 0.45; B.ai(1); if (opt.auto || B.auto) B.ai(0); }
    for (const a of sp) {
      if (!a.alive) { a.dieT += dt; continue; }
      a.hit = Math.max(0, a.hit - dt); a.fire = Math.max(0, a.fire - dt);
      const u = UNITS[a.t], dir = a.s ? -1 : 1, baseX = a.s ? LANE.X0 : LANE.X1, S = SD[a.s];
      const mv = dt * (S.slow || 1) * (u.cls === 'veh' ? S.vslow || 1 : 1);
      // 救急車: まわりの なかまを なおす
      if (u.heal) { a.cd -= dt; if (a.cd <= 0) { a.cd = u.cd; for (const b of sp) if (b.alive && b.s === a.s && b !== a && Math.abs(b.x - a.x) < u.range && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.04 * Math.min(3, a.k / Math.max(1, b.k)) + u.heal * lvMult(S.src.lv[a.t])); } }
      // 空母: 戦闘機を 出しつづける
      if (u.spawn) { a.cd -= dt; if (a.cd <= 0) { a.cd = u.cd; spawn(a.s, u.spawn, Math.max(1, Math.round(a.k * 0.6)), a.x, true); } }
      // いちばん 近い まえの てき
      let best = null, bd = Infinity;
      if (!u.bomb) for (const b of sp) if (b.alive && b.s !== a.s) { const d = (b.x - a.x) * dir; if (d > -20 && d < bd && !(UNITS[b.t].cls === 'air' && u.cls === 'art')) { bd = d; best = b; } }
      const dBase = (baseX - a.x) * dir;
      const tgtBase = !best || dBase <= bd, tgtD = tgtBase ? dBase : bd;
      // 輸送ヘリ: てきの 近くで 歩兵を おろして かえる
      if (u.drop) {
        if (!a.dropped && (tgtD < u.range || (a.s ? a.x < LANE.W * 0.45 : a.x > LANE.W * 0.55))) { a.dropped = true; for (let i = 0; i < 2; i++) { const d = spawn(a.s, 'inf', Math.ceil(a.k * u.drop / 2), a.x - dir * i * 14, true); d.y = 240 + i * 50; } }
        a.x += (a.dropped ? -dir : dir) * u.spd * mv;
        if (a.dropped && (a.x < LANE.X0 - 30 || a.x > LANE.X1 + 30)) { a.alive = false; a.gone = true; a.dieT = 9; }
        continue;
      }
      // 爆撃機: まっすぐ 陣地へ。とちゅうで 下に ばくだん
      if (u.bomb) {
        a.cd -= dt;
        if (a.cd <= 0) { const below = sp.some(b => b.alive && b.s !== a.s && UNITS[b.t].cls !== 'air' && Math.abs(b.x - a.x) < u.splash); if (below || dBase < u.range + 30) { a.cd = u.cd; a.fire = 0.2; if (below) blast(a, a.x, 300, u.splash); else hitBase(a.s, a.dmg * u.vs.base); } }
        if (dBase > u.range) a.x += dir * u.spd * mv;
        continue;
      }
      if (tgtD > u.range * (u.splash || u.range > 200 ? S.rng || 1 : 1)) { a.x += dir * u.spd * mv; continue; }
      // ドカン系(ミサイル・ころがり ばくだん): ぶつかって ばくはつ
      if (u.boom) { a.alive = false; a.gone = true; if (!a.bonus) S.dead[a.t] += a.k; if (tgtBase) hitBase(a.s, a.dmg * ((u.vs || {}).base || 1)); blast(a, tgtBase ? a.x + dir * 20 : best.x, tgtBase ? 300 : best.y, u.boom); continue; }
      if (!u.dmg) continue;
      a.cd -= dt;
      if (a.cd <= 0) {
        a.cd = u.cd * (0.85 + rnd() * 0.3); a.fire = 0.12;
        const arc = !!u.splash;
        if (tgtBase) B.shots.push({ base: true, x0: a.x + dir * 14, y0: a.y - 12, x1: baseX, y1: 270, t: 0, T: arc ? 0.9 : 0.25, art: arc, dmg: a.dmg, from: a.t, s: a.s });
        else B.shots.push({ b: best, x0: a.x + dir * 14, y0: a.y - (u.cls === 'air' ? 0 : 12), x1: best.x, y1: best.y - 8, t: 0, T: arc ? 0.9 : Math.max(0.08, Math.hypot(best.x - a.x, best.y - a.y) / 750), art: arc, dmg: a.dmg, from: a.t, s: a.s });
        if (B.onShot) B.onShot(a.t);
      }
    }
    for (const sh of B.shots) {
      sh.t += dt;
      if (sh.t < sh.T || sh.done) continue;
      sh.done = true;
      const u = UNITS[sh.from], fogM = SD[sh.s].fog && (sh.from === 'sniper' || sh.from === 'art') ? 0.5 : 1;
      if (sh.base) { hitBase(sh.s, sh.dmg * ((u.vs || {}).base || 1) * fogM); B.booms.push({ x: sh.x1 + (rnd() - 0.5) * 20, y: sh.y1, t: 0, big: !!sh.art }); continue; }
      if (sh.art) {
        for (const b of sp) if (b.alive && b.s !== sh.s && UNITS[b.t].cls !== 'air' && Math.hypot(b.x - sh.x1, b.y - sh.y1) < u.splash) hurtA(b, sh.dmg * (b === sh.b ? 1 : 0.6) * mulOf(sh.from, b) * ramp() * fogM);
        B.booms.push({ x: sh.x1, y: sh.y1, t: 0, big: true }); if (B.onBoom) B.onBoom(true);
      } else {
        if (sh.b.alive) hurtA(sh.b, sh.dmg * mulOf(sh.from, sh.b) * ramp() * fogM);
        if (rnd() < 0.3) B.booms.push({ x: sh.x1 + (rnd() - 0.5) * 10, y: sh.y1, t: 0, big: false });
      }
    }
    B.shots = B.shots.filter(s => !s.done);
    for (const b of B.booms) b.t += dt;
    B.booms = B.booms.filter(b => b.t < 0.6);
    if (sp.length > 160) { for (let i = sp.length - 1; i >= 0; i--) if (!sp[i].alive && sp[i].dieT > 2) sp.splice(i, 1); }
    // 勝ち負け
    if (SD[1].base <= 0) B.end = { win: true };
    else if (SD[0].base <= 0) B.end = { win: false };
    else {
      const out = s => !sp.some(a => a.alive && a.s === s && UNITS[a.t].dmg) && !SD[s].types.some(t => B.canUse(s, t));
      if (out(0) && out(1)) B.end = { win: B.score(0) >= B.score(1), time: true };
      else if (B.t >= TMAX) B.end = { win: B.score(0) > B.score(1), time: true };
    }
  };
  // のこりの 強さ(陣地 + 兵)
  B.left = s => { const S = SD[s]; let v = 0; for (const t of UT) v += S.stock[t] * UNITS[t].cost; for (const a of sp) if (a.alive && a.s === s && !a.bonus) v += UNITS[a.t].cost * a.k * a.hp / a.max; return v; };
  B.score = s => SD[s].base / SD[s].baseMax + 0.5 * B.left(s) / Math.max(1, SD[s].val0);
  // ひっさつ(1回だけ): くうしゅう = てきが いちばん あつまっている 所を まとめて こうげき / えんぐん = ⚡が まんたん・まち時間 なし・⚡が はやく たまる
  B.special = kind => {
    if (kind === 'air') {
      const en = sp.filter(a => a.alive && a.s === 1 && UNITS[a.t].cls !== 'air');
      let best = LANE.X1 - 60, bn = 0; for (const a of en) { const n = en.filter(b => Math.abs(b.x - a.x) < 110).length; if (n > bn) { bn = n; best = a.x; } }
      for (const a of en) if (Math.abs(a.x - best) < 110) { hurtA(a, a.max * 0.5); a.hit = 0.3; }
      hitBase(0, SD[1].baseMax * 0.12);
      for (let i = 0; i < 6; i++) B.booms.push({ x: best - 100 + i * 40, y: 250 + (i % 3) * 35, t: 0, big: true });
      B.air = { x: best, t: 0 }; if (B.onBoom) B.onBoom(true);
    } else { const S = SD[0]; S.en = S.cap; S.cdl = {}; S.R *= 1.3; B.help = { t: 0 }; }
  };
  B.frac = () => [0, 1].map(s => SD[s].base / SD[s].baseMax);
  B.dead = s => Object.assign({}, SD[s].dead);
  return B;
}
// 画面なしで 最後まで 動かす(両方 おまかせ。テスト用)
function simBattle(left, right, rnd, opt = {}) { const B = makeBattle(left, right, rnd, Object.assign({ auto: true }, opt)); while (!B.end) B.step(1 / 20); return { win: B.end.win, t: B.t, frac: B.frac(), deadL: B.dead(0), deadR: B.dead(1) }; }
