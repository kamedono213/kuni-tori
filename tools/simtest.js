// バトルの 長さと 勝ちやすさを 画面なしで はかる。実行: node tools/simtest.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { ENV: process.env, console, Math, JSON, Object, Array, Date, Set, Map, String, Number };
vm.createContext(ctx);
for (const f of ['mapdata.js', 'core.js', 'units.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
function run(L, R, n = 30) { let w = 0, ts = []; for (let i = 0; i < n; i++) { const r = simBattle(L, R); if (r.win) w++; ts.push(r.t); } ts.sort((a,b)=>a-b); return { win: w / n, med: ts[n >> 1].toFixed(1), max: ts[n - 1].toFixed(1) }; }
const LV = {}; UT.forEach(t => { LV[t] = 1; });
const AR = o => { const a = {}; UT.forEach(t => { a[t] = o[t] || 0; }); return { army: a, lv: LV }; };
function run(L, R, n = 30, opt) { let w = 0, ts = []; for (let i = 0; i < n; i++) { const r = simBattle(L, R, Math.random, opt); if (r.win) w++; ts.push(r.t); } ts.sort((a,b)=>a-b); return { win: w / n, med: ts[n >> 1].toFixed(1), max: ts[n - 1].toFixed(1) }; }
for (const [c, diff] of [['lu', 1], ['be', 1], ['fr', 1], ['de', 1], ['ru', 1], ['cn', 0], ['us', 2]]) {
  const p = enemyPower(c, c, [0.65, 1, 1.4][diff], 0, 0); const e = enemyArmy(p);
  console.log(c, 'V', Math.round(p.V), JSON.stringify(Object.fromEntries(Object.entries(e.army).filter(x => x[1]))));
}
const E = (o, tier) => Object.assign(AR(o), { tier: tier || 1, need: 1, defMul: 1 });
console.log('8inf vs 8inf', JSON.stringify(run(AR({inf:8}), E({inf:8}))));
console.log('12inf vs 8inf', JSON.stringify(run(AR({inf:12}), E({inf:8}))));
console.log('mix300 vs mix300', JSON.stringify(run(AR({inf:15,tank:2,art:1}), E({inf:15,tank:2,art:1}))));
console.log('2000 vs 2000', JSON.stringify(run(AR({inf:90,tank:12,art:5,heli:3}), E({inf:90,tank:12,art:5,heli:3}))));
console.log('2600 vs 2000', JSON.stringify(run(AR({inf:117,tank:16,art:6,heli:4}), E({inf:90,tank:12,art:5,heli:3}))));
console.log('tank300 vs inf300', JSON.stringify(run(AR({tank:7}), E({inf:30}))));
console.log('art vs tank', JSON.stringify(run(AR({art:4}), E({tank:6}))));
console.log('jet vs heli', JSON.stringify(run(AR({jet:5}), E({heli:4}))));
console.log('all20 vs 4000', JSON.stringify(run(AR({inf:40,tank:10,art:4,heli:3,apc:5,sniper:6,jet:3,drone:8}), E({inf:160,tank:20,art:10,heli:6,jet:5}), 20, {coast:true})));
console.log('big 8000 vs 8000', JSON.stringify(run(AR({inf:300,tank:40,art:20,heli:10,jet:10,heavy:5,bomber:4}), E({inf:300,tank:40,art:20,heli:10,jet:10,heavy:5,bomber:4},2), 10)));
`, ctx);

// 通しプレイ: 子どもの つもりで(いちばん弱い国から せめる・コインは 兵と 強化に 使う)世界統一まで 何戦 かかるか
for (const f of ['logic.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
var save = () => {}; var RANDOM = false; var process = { env: ENV };
var TS; function play(me, diff) { TS = [];
  S.g = newGame(me, 'red', diff, 'normal');
  odd = [0,0,0,0,0]; let loses = 0, sur = 0, maxStreak = 0, streak = 0;
  for (let i = 0; i < 3000 && myCount() < COUNTRIES.length; i++) {
    const g = G();
    // 強化 → 兵
    const ul = BUY.filter(t => unlocked(t) && !SEA_U.has(t));
    for (const t of ['inf', 'tank', 'art', 'jet'].filter(t => ul.includes(t))) while (g.lv[t] < 10 && upCost(t, g.lv[t]) < g.coins * 0.25) upgrade(t);
    for (let k = 0; k < 400 && g.coins >= 10; k++) { const t = ul[Math.floor(Math.random() * ul.length)]; if (!buy(t, 1) && g.coins < 60) buy('inf', 1); }
    const at0 = [...attackable().keys()].map(c => ({ c, f: foeOf(c) })).sort((a, b) => a.f.V - b.f.V); const pick = RANDOM ? at0[Math.floor(Math.random() * at0.length)] : at0[0]; const at = pick; odd[oddsOf(at.f.V, at.f.tier).k]++;
    const od = oddsOf(at.f.V, at.f.tier);
    let res;
    if (od.k === 0 && !RANDOM) { res = { win: true, surrender: true, deadL: {}, deadR: {} }; sur++; }
    else res = simBattle({ army: g.army, lv: g.lv, deck: g.deck }, at.f, Math.random, { coast: at.f.coast });
    applyResult(at.c, at.f, res, false); if (res.t) TS.push(res.t);
    if (process.env.V && i % 10 === 0) console.log(i, myCount(), Math.round(myValue()), BY[at.c].n, Math.round(at.f.V), od.t, res.win);
    if (!res.win) { loses++; streak++; maxStreak = Math.max(maxStreak, streak); } else streak = 0;
  }
  const g = G();
  return me + ' ' + ['easy','norm','hard'][diff] + ': 国 ' + myCount() + ' 戦 ' + g.battles + ' 負け ' + loses + ' 連敗max ' + maxStreak + ' こうさん ' + sur + ' 兵 ' + armyCount(g.army) + ' lv ' + JSON.stringify(g.lv) + ' odds ' + odd.join('/') + ' 時間 ' + (TS.sort((a,b)=>a-b), [0.1,0.5,0.9].map(q => Math.round(TS[Math.floor(TS.length*q)]||0)).join('/'));
}
var odd; for (const R of (process.env.R ? [process.env.R === '1'] : [false, true])) { RANDOM = R; for (const d of (process.env.D ? [+process.env.D] : [0, 1, 2])) for (const me of (process.env.ME ? [process.env.ME] : ['lu', 'us'])) console.log((R ? 'ランダム ' : '弱い順 ') + play(me, d)); }
`, ctx);
