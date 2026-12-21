// ---------- ユニット・軍の強さ・バトルの しくみ(画面を使わない部分。tools/simtest.js でも 動かす)
// バトルは「街とり」(citywar.js・warscreen.js)。札として 使うのは CARD の 8つ(兵器は citywar.js の UNIT)。歩兵と そのほかの 兵器は 始めの 兵を 少し ふやす。
// hp・dmg などは Ver2 の 横出撃バトルの 数(いまは 使っていない)
const UNITS = {
  inf: { name: '歩兵', cls: 'light', cost: 10, hp: 10, dmg: 2, cd: 1.0, range: 90, spd: 28, vs: { art: 2 }, note: '始めの 兵が 少し ふえる' },
  horse: { name: '騎兵', cls: 'light', cost: 16, hp: 14, dmg: 3, cd: 0.9, range: 45, spd: 55, vs: { art: 2.5 }, note: 'とても はやい。白い 街と 大砲に つよい' },
  tank: { name: '戦車', cls: 'veh', cost: 45, hp: 52, dmg: 11, cd: 1.6, range: 140, spd: 22, vs: { light: 2 }, note: '歩兵に つよい。おそい。大砲に よわい' },
  art: { name: '大砲', cls: 'art', cost: 70, hp: 24, dmg: 15, cd: 2.6, range: 320, spd: 13, splash: 46, vs: { veh: 2 }, note: '街から となりを うちつづける。戦車に つよい' },
  bike: { name: 'バイク兵', cls: 'veh', cost: 30, hp: 22, dmg: 5, cd: 0.6, range: 80, spd: 62, vs: { light: 1.5 }, note: 'はやい。兵に つよい' },
  heli: { name: 'ヘリ', cls: 'air', cost: 110, hp: 90, dmg: 14, cd: 0.7, range: 180, spd: 40, vs: { veh: 2 }, note: '歩兵を のせて どの 街へも とぶ' },
  medic: { name: '救急車', cls: 'veh', cost: 50, hp: 40, dmg: 0, cd: 1.5, range: 150, spd: 26, heal: 5, note: 'いる 街の 兵が はやく ふえる。兵器も なおる' },
  sniper: { name: '狙撃兵', cls: 'light', cost: 28, hp: 8, dmg: 9, cd: 2.2, range: 340, spd: 20, vs: { light: 2.5 }, note: 'とおくから 兵を ねらう' },
  apc: { name: '装甲車', cls: 'veh', cost: 55, hp: 70, dmg: 7, cd: 0.8, range: 110, spd: 36, vs: { light: 2 }, note: 'かたくて はやい。兵に つよい' },
  jet: { name: '戦闘機', cls: 'air', cost: 90, hp: 60, dmg: 10, cd: 0.8, range: 220, spd: 60, vs: { air: 3 }, gnd: 0.6, note: '空の てきに とても つよい' },
  drone: { name: 'ドローン', cls: 'air', cost: 20, hp: 12, dmg: 3, cd: 0.7, range: 90, spd: 50, vs: { light: 1.5 }, note: 'やすい。空から 兵を ねらう' },
  guard: { name: '重装兵', cls: 'light', cost: 40, hp: 70, dmg: 3, cd: 1.0, range: 50, spd: 22, note: 'とても かたい。まえで まもる' },
  missile: { name: 'ミサイル', cls: 'air', cost: 35, hp: 10, dmg: 45, cd: 1, range: 24, spd: 150, boom: 70, vs: { air: 3 }, note: '4びょう後に 街の 兵を 大きく へらす' },
  supply: { name: '補給車', cls: 'veh', cost: 60, hp: 45, dmg: 0, cd: 1, range: 60, spd: 14, energy: 0.25, note: 'いる 街と となりの 街の 兵が はやく ふえる' },
  trans: { name: '輸送ヘリ', cls: 'air', cost: 90, hp: 80, dmg: 0, cd: 1, range: 200, spd: 45, drop: 5, note: '歩兵を 5にん はこんで くる' },
  panjan: { name: 'ころがり ばくだん', cls: 'veh', cost: 40, hp: 30, dmg: 60, cd: 1, range: 20, spd: 70, boom: 70, vs: { base: 3 }, note: 'ころがって ドカン!陣地に つよい' },
  eng: { name: '工兵車', cls: 'veh', cost: 60, hp: 80, dmg: 8, cd: 1.2, range: 50, spd: 24, vs: { base: 4 }, note: '自分の 街を とりでに する' },
  bomber: { name: 'ステルス爆撃機', cls: 'air', cost: 220, hp: 200, dmg: 40, cd: 1.3, range: 40, spd: 42, splash: 60, bomb: true, vs: { base: 2 }, note: 'さいきょう。上から ばくだんを おとす' },
  heavy: { name: '重戦車', cls: 'veh', cost: 160, hp: 240, dmg: 30, cd: 2.2, range: 160, spd: 14, vs: { light: 2, veh: 1.5 }, note: 'とても かたくて つよい。おそい' },
  ship: { name: '戦艦', cls: 'sea', cost: 120, hp: 150, dmg: 20, cd: 2, range: 400, spd: 12, splash: 30, vs: { light: 1.5, veh: 1.5 }, note: '海の ある バトルだけ。とおくから うつ' },
  sub: { name: '潜水艦', cls: 'sea', cost: 100, hp: 110, dmg: 30, cd: 2, range: 170, spd: 18, vs: { sea: 3, base: 2 }, note: '海の バトルだけ。船に とても つよい' },
  goei: { name: '護衛艦', cls: 'sea', cost: 130, hp: 160, dmg: 12, cd: 0.6, range: 320, spd: 14, vs: { air: 3 }, gnd: 0.5, note: '海の バトルだけ。空に つよい' },
  carrier: { name: '空母', cls: 'sea', cost: 300, hp: 420, dmg: 0, cd: 7, range: 100, spd: 8, spawn: 'jet', note: '海の バトルだけ。戦闘機を 出しつづける' },
  elite: { name: 'エリート兵', cls: 'light', cost: 30, hp: 26, dmg: 5.5, cd: 0.9, range: 110, spd: 32, vs: { art: 2 }, nobuy: true, note: '大国の ほりょ。始めの 兵が ふえる' },
};
const UT = Object.keys(UNITS);
const BUY = ['tank', 'art', 'horse', 'heli', 'medic', 'eng', 'missile', 'supply', 'inf']; // いま やとえる もの(歩兵の ほかは 札)。ほかの 兵器は 持っていれば 始めの 兵が 少し ふえる
// バトルで 使う 札
// tg: own=自分の 街を タップ(兵器は 街に 出て、たおされるまで のこる。工兵車は とりでに) / foe=てきか 白い 街を タップ
const CARD = {
  tank: { tg: 'own', say: '歩兵に つよい', how: '戦車: 自分の 街を タップして 出す。なぞると いっしょに 進む' },
  art: { tg: 'own', say: 'となりを うつ', vs: '戦車に つよい', how: '大砲: てきの となりの 街に おこう。ずっと うちつづける' },
  horse: { tg: 'own', say: 'はやい', vs: '大砲に つよい', how: '騎兵: 白い 街や 大砲の となりに 出そう。すぐに とれる' },
  heli: { tg: 'own', say: 'どこへも とぶ', how: 'ヘリ: 兵の 多い 街に 出そう。なぞると 兵を のせて とぶ' },
  medic: { tg: 'own', say: '兵が ふえる', how: '救急車: 兵を ふやしたい 街に おこう。兵器も なおす' },
  eng: { tg: 'own', say: 'とりでを 作る', how: '工兵車: 自分の 街を タップ。となりの てきを うつ 🛡️とりでに' },
  missile: { tg: 'foe', say: 'あとで ドカン', how: 'ミサイル: ねらう 街を タップ。4びょう後に 兵が とても へる' },
  supply: { tg: 'own', say: 'まわりも ふえる', how: '補給車: 自分の 街の まん中に おこう。となりの 街も ふえる' },
};
const CARDS = Object.keys(CARD);
// やとえる ように なる 条件: n=とった国の数 / sea=船で 上陸した回数 / big=大国に 勝った回数 / cont=せいはした 大陸の数
const UNLOCK = { inf: { n: 0 }, tank: { n: 0 }, horse: { n: 3 }, art: { n: 2 }, bike: { n: 8 }, heli: { n: 5 }, medic: { n: 8 }, sniper: { n: 16 }, apc: { n: 20 }, jet: { n: 25 }, drone: { n: 30 }, guard: { n: 35 }, missile: { n: 18 }, supply: { n: 25 }, trans: { n: 60 }, panjan: { n: 70 }, eng: { n: 12 }, bomber: { n: 100 }, ship: { sea: 1 }, sub: { sea: 4 }, goei: { sea: 8 }, heavy: { big: 1 }, carrier: { cont: 1 } };
const unlockText = t => { const u = UNLOCK[t]; return u.n != null ? `国を ${u.n}こ とる` : u.sea ? `船で ${u.sea}回 上陸する` : u.big ? '大国に 勝つ' : '大陸を 1つ ぜんぶ とる'; };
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
function enemyRoster(p) { return p.V >= 600 ? ['inf', 'tank', 'art', 'heli'] : p.V >= 250 ? ['inf', 'tank', 'art'] : p.V >= 90 ? ['inf', 'tank'] : ['inf']; }
function enemyArmy(p) {
  const { V, L } = p, army = {}, lv = {}; UT.forEach(t => { army[t] = 0; lv[t] = L; });
  const ro = enemyRoster(p), rest = ro.length - 1;
  for (const t of ro) { const sh = t === 'inf' ? (rest ? 0.4 : 1) : 0.6 / rest; army[t] = Math.round(V * sh / (UNITS[t].cost * lvMult(L))); }
  if (armyCount(army) < 1) army.inf = 1;
  return { army, lv };
}

