// バトルの 長さと 勝ちやすさを 画面なしで はかる。実行: node tools/simtest.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { ENV: process.env, console, Math, JSON, Object, Array, Date, Set, Map, String, Number };
vm.createContext(ctx);
for (const f of ['mapdata.js', 'core.js', 'units.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
function run(L, R, n = 30) { let w = 0, ts = []; for (let i = 0; i < n; i++) { const r = simBattle(L, R); if (r.win) w++; ts.push(r.t); } ts.sort((a,b)=>a-b); return { win: w / n, med: ts[n >> 1].toFixed(1), max: ts[n - 1].toFixed(1) }; }
const lv1 = { inf: 1, tank: 1, art: 1, heli: 1 };
const start = { army: { inf: 8, tank: 0, art: 0, heli: 0 }, lv: lv1 };
for (const [c, diff] of [['lu', 1], ['be', 1], ['fr', 1], ['de', 1], ['ru', 1], ['cn', 0], ['us', 2]]) {
  const p = enemyPower(c, c, [0.65, 1, 1.4][diff], 0, 0); const e = enemyArmy(p);
  console.log(c, 'V', Math.round(p.V), JSON.stringify(e.army));
}
const mk = (inf, tank, art, heli) => ({ army: { inf, tank, art, heli }, lv: lv1 });
console.log('8inf vs 8inf', JSON.stringify(run(mk(8,0,0,0), mk(8,0,0,0))));
console.log('12inf vs 8inf', JSON.stringify(run(mk(12,0,0,0), mk(8,0,0,0))));
console.log('20inf vs 20inf', JSON.stringify(run(mk(20,0,0,0), mk(20,0,0,0))));
console.log('mix300 vs mix300', JSON.stringify(run(mk(15,2,1,0), mk(15,2,1,0))));
console.log('2000 vs 2000', JSON.stringify(run(mk(90,12,5,3), mk(90,12,5,3))));
console.log('2600 vs 2000', JSON.stringify(run(mk(117,16,6,4), mk(90,12,5,3))));
console.log('tank300 vs inf300', JSON.stringify(run(mk(0,7,0,0), mk(30,0,0,0))));
console.log('art vs inf', JSON.stringify(run(mk(0,0,4,0), mk(28,0,0,0))));
console.log('heli vs inf', JSON.stringify(run(mk(0,0,0,3), mk(33,0,0,0))));
`, ctx);

// 通しプレイ: 子どもの つもりで(いちばん弱い国から せめる・コインは 兵と 強化に 使う)世界統一まで 何戦 かかるか
for (const f of ['logic.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
var save = () => {}; var RANDOM = false; var process = { env: ENV };
function play(me, diff) {
  S.g = newGame(me, 'red', diff, 'normal');
  odd = [0,0,0,0,0]; let loses = 0, sur = 0, maxStreak = 0, streak = 0;
  for (let i = 0; i < 3000 && myCount() < COUNTRIES.length; i++) {
    const g = G();
    // 強化 → 兵
    for (const t of ['inf', 'tank', 'art', 'jet']) while (g.lv[t] < 10 && upCost(t, g.lv[t]) < g.coins * 0.25) upgrade(t);
    while (g.coins >= 45) { if (g.coins >= 70 && Math.random() < 0.2) buy('art', 1); else if (Math.random() < 0.5) buy('tank', 1); else buy('inf', 1); }
    while (g.coins >= 10) buy('inf', 1);
    const at0 = [...attackable().keys()].map(c => ({ c, f: foeOf(c) })).sort((a, b) => a.f.V - b.f.V); const pick = RANDOM ? at0[Math.floor(Math.random() * at0.length)] : at0[0]; const at = pick; odd[oddsOf(at.f.V, at.f.tier).k]++;
    const od = oddsOf(at.f.V, at.f.tier);
    let res;
    if (od.k === 0 && !RANDOM) { res = { win: true, surrender: true, deadL: {}, deadR: {} }; sur++; }
    else res = simBattle({ army: g.army, lv: g.lv }, at.f);
    applyResult(at.c, at.f, res, false);
    if (process.env.V && i % 10 === 0) console.log(i, myCount(), Math.round(myValue()), BY[at.c].n, Math.round(at.f.V), od.t, res.win);
    if (!res.win) { loses++; streak++; maxStreak = Math.max(maxStreak, streak); } else streak = 0;
  }
  const g = G();
  return me + ' ' + ['easy','norm','hard'][diff] + ': 国 ' + myCount() + ' 戦 ' + g.battles + ' 負け ' + loses + ' 連敗max ' + maxStreak + ' こうさん ' + sur + ' 兵 ' + armyCount(g.army) + ' lv ' + JSON.stringify(g.lv) + ' odds ' + odd.join('/');
}
var odd; for (const R of (process.env.R ? [process.env.R === '1'] : [false, true])) { RANDOM = R; for (const d of (process.env.D ? [+process.env.D] : [0, 1, 2])) for (const me of (process.env.ME ? [process.env.ME] : ['lu', 'us'])) console.log((R ? 'ランダム ' : '弱い順 ') + play(me, d)); }
`, ctx);
