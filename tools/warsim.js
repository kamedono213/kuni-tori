// 街とりの 自動対戦: 同じ 始めの 兵で、操作の うまさで 差が つくか。実行: node tools/warsim.js [回数]
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, Math, JSON, Object, Array, Set, Map, String, Number, NN: +process.argv[2] || 200 }; vm.createContext(ctx);
for (const f of ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
function play(opt, pol, every = 1.6) { const W = makeWar(opt); let nx = 1; while (!W.over) { W.enemy(0.05); nx -= 0.05; if (nx <= 0) { nx = every; if (pol === 'aim') W.aim(1); else if (pol === 'rnd') W.random(1); } W.step(0.05); W.ev.length = 0; } return W; }
const pct = (a, n) => Math.round(a / n * 100);
for (const [nm, cs, lvl, more] of [['小国(やさしい)', ['lu','sg','mt','gh','pt','fj'], 0, 0], ['小国(ふつう)', ['lu','sg','mt','gh','pt','fj'], 0.3, 0], ['ふつうの国 後半', ['cl','no','pe','dz','vn','ke'], 0.8, 0], ['大国2', ['jp','id','fr','br','in','tr'], 1.2, 1], ['大国3', ['ru','us','cn'], 1.8, 1], ['大国3 むずかしい', ['ru','us','cn'], 2.6, 1]]) {
  let s = nm + ' lvl' + lvl + ': ';
  for (const pol of ['none', 'rnd', 'aim']) { let w = 0, cap = 0, ts = []; for (let i = 0; i < NN; i++) { const W = play({ c: cs[i % cs.length], lvl, more, adv: 1 }, pol); if (W.win) w++; if (W.why !== 'time') cap++; ts.push(W.T); } ts.sort((a, b) => a - b); s += pol + ' 勝ち' + pct(w, NN) + '%(時間切れ' + (100 - pct(cap, NN)) + '% ' + [0.1, 0.5, 0.9].map(q => Math.round(ts[Math.floor(NN * q)])).join('/') + '秒)  '; }
  console.log(s);
}
for (const adv of [0.85, 1, 1.25]) { let o = ''; for (const pol of ['rnd', 'aim']) { let w = 0; for (let i = 0; i < NN; i++) if (play({ c: ['fr','jp','br'][i % 3], lvl: 1.2, more: 1, adv }, pol).win) w++; o += pol + ' ' + pct(w, NN) + '%  '; } console.log('軍の差 ' + adv, o); }
for (const ev of [1, 1.6, 3, 5]) { let w = 0; for (let i = 0; i < NN; i++) if (play({ c: ['fr','jp','br'][i % 3], lvl: 1.2, more: 1, adv: 1 }, 'aim', ev).win) w++; console.log('ねらう・操作の間かく ' + ev + '秒', pct(w, NN) + '%'); }
`, ctx);
