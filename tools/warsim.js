// 街とりの 自動対戦: 同じ 始めの 兵で、うで前・特別な 街・札で 勝ちが どう かわるか。実行: node tools/warsim.js [回数]
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, process, Math, JSON, Object, Array, Set, Map, String, Number, NN: +process.argv[2] || 200 }; vm.createContext(ctx);
for (const f of ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
// pol: none=何もしない rnd=でたらめ aim=手うすな街(特別な街は 気にしない) spot=特別な街を 先に。cards=つかう 札
function play(opt, pol, cards = [], every = 1.6) {
  const W = makeWar(opt); let nx = 1; if (opt.give != null) spotsOf(opt.c).forEach(([i]) => { W.N[i].own = opt.give; W.N[i].t = 8; }); cards = cards.slice();
  while (!W.over) { W.enemy(0.05); nx -= 0.05;
    if (nx <= 0) { nx = every; if (pol === 'rnd') W.random(1); else if (pol !== 'none') { const mk = opt.dodge && W.M.find(m => m.own === 2 && m.k === 'art' && W.N[m.i].own === 1); if (mk) { const a = W.N[mk.i], to = a.nb.map(k => W.N[k]).filter(n => n.own === 1)[0] || a.nb.map(k => W.N[k]).sort((x, y) => x.t - y.t)[0]; W.send([a.i], to.i, 1); nx = 0.4; } const i = cards.findIndex(k => W.think(k, 1)); if (i >= 0) cards.splice(i, 1); else W.aim(1, { w: pol === 'spot' ? 1 : pol === 'skip' ? -3 : 0.5, cap: pol === 'wide' ? (W.count(1) > W.N.length * 0.6 || W.T > 50 ? 30 : -60) : 30, hold: pol === 'hold' ? 8 : 0, only: pol === 'dash' && W.T < 50 ? toCap(W) : null }); } }
    W.step(0.05); W.ev.length = 0; }
  return W;
}
// 首都までの いちばん 近い 道の 街だけ
function toCap(W) { const pv = new Map(), q = W.N.filter(n => n.own === 1).map(n => n.i); q.forEach(i => pv.set(i, -1)); while (q.length) { const k = q.shift(); if (k === W.capI()) break; W.N[k].nb.forEach(j => { if (!pv.has(j)) { pv.set(j, k); q.push(j); } }); } const s = new Set(); let z = W.capI(); while (z !== -1 && z != null) { s.add(z); z = pv.get(z); } return s; }
const pct = (a, n) => Math.round(a / n * 100), small = ['lu','sg','mt','gh','pt','fj','bt','ls'], mid = ['cl','no','pe','dz','vn','ke'], bigs = ['jp','id','fr','br','in','tr'], top3 = ['ru','us','cn'];
const run = (cs, o, pol, cards, ev) => { let w = 0, ts = []; for (let i = 0; i < NN; i++) { const W = play(Object.assign({ c: cs[i % cs.length], adv: 1, pers: persOf(cs[i % cs.length]) }, o), pol, cards, ev); if (W.win) w++; ts.push(W.T); } ts.sort((a, b) => a - b); return { w: pct(w, NN), md: Math.round(ts[NN >> 1]), to: pct(ts.filter(t => t >= 90).length, NN) }; };
const MIX = ['tank', 'art', 'heli', 'medic'];
console.log('勝ち%(まんなかの 秒・時間切れ%)  何もしない / でたらめ / ねらう(札なし) / 特別な街を先に(札なし) / ねらう+札 / 特別+札');
const SET = [['小国 やさしい', small, { lvl: 0, ease: true }], ['はじめの 2〜5か国 ふつう', small, { lvl: 0.15, pers: '' }], ['小国 ふつう', small, { lvl: 0.3 }], ['ふつうの国 後半', mid, { lvl: 0.8 }], ['大国', bigs, { lvl: 1.2, more: 1, boss: 1 }], ['超大国', top3, { lvl: 1.8, more: 1, boss: 2 }], ['超大国 むずかしい', top3, { lvl: 2.6, more: 1, boss: 2 }]];
for (const [nm, cs, o] of SET) console.log(nm, [['none'], ['rnd'], ['aim'], ['spot'], ['aim', MIX], ['spot', MIX]].map(([p, c]) => { const r = run(cs, o, p, c); return r.w + '%(' + r.md + '秒・' + r.to + '%)'; }).join(' / '));
console.log('人の 速さ(3秒に 1回)で 特別+札: ' + SET.map(([nm, cs, o]) => { const r = run(cs, o, 'spot', MIX, 3); return nm + ' ' + r.w + '%(' + r.md + '秒)'; }).join(' / '));
if (!process.env.SHORT) {
console.log('大国の 札を よける(札4まい もって): 大国・超大国・超大国むずかしい', SET.slice(4).map(([, cs, o]) => [false, true].map(d => run(cs, Object.assign({ dodge: d }, o), 'spot', MIX).w).join('→')).join(' / '));
const P = { dash: '首都へ まっすぐ', wide: '先に 街を ふやす', hold: '街を からに しない', aim: 'ねらう' };
for (const [nm, cs, o] of [['ふつうの国', mid, { lvl: 1.1 }], ['大国', bigs, { lvl: 1.5, more: 1, boss: 1 }]]) for (const pe of Object.keys(PERS)) console.log('性格', nm, PERS[pe].name, Object.keys(P).map(p => { const r = run(cs, Object.assign({ pers: pe }, o), p, MIX); return P[p] + ' ' + r.w + '%(' + r.md + ')'; }).join(' / '), 'でたらめ', run(cs, Object.assign({ pers: pe }, o), 'rnd').w);
for (const wx of ['', ...Object.keys(WXFX)]) console.log('天気', wx ? WX[wx].name : 'なし', [['rnd', []], ['spot', []], ['spot', ['tank', 'horse']], ['spot', ['art', 'missile']], ['spot', ['heli', 'heli']], ['spot', ['medic', 'supply']]].map(([p, c]) => { const r = run(mid.concat(bigs), { lvl: 1.1, wx }, p, c); return (c.map(k => UNITS[k].name).join('') || (p === 'rnd' ? 'でたらめ' : '札なし')) + ' ' + r.w + '%(' + r.md + ')'; }).join(' / '));
const M = [['ふつうの国', mid, { lvl: 1.2 }], ['大国', bigs, { lvl: 1.6, more: 1, boss: 1 }], ['超大国', top3, { lvl: 2.4, more: 1, boss: 2 }]];
console.log('札ごと(同じ札 2まい)の 勝ち% ' + M.map(m => m[0]).join('/'));
for (const k of ['', 'tank', 'art', 'horse', 'heli', 'medic', 'eng', 'missile', 'supply']) console.log((k ? UNITS[k].name : '札なし').padEnd(8, '　'), M.map(([, cs, o]) => run(cs, o, 'spot', k ? [k, k] : []).w).join(' / '));
console.log('特別な街の 重み(ふつうの国/大国): 始めから てきの もの → 自分の もの。「ふつうの街」は 同じ 場所に 特別な力が ない 時');
{ const org = spotsOf; for (const k of ['', 'fac', 'fort', 'air']) { spotsOf = c => org(c).map(s => [s[0], k]); console.log(k ? SPOT[k].name : 'ふつうの街', M.slice(0, 2).map(([, cs, o]) => [2, 1].map(g => run(cs, Object.assign({ give: g }, o), 'aim').w).join(' → ') + '  /取りにいかない・先に取る ' + ['skip', 'spot'].map(p => run(cs, o, p).w).join('・')).join('  |  ')); } spotsOf = org; }
for (const ev of [1, 1.6, 3, 5]) console.log('大国・操作の間かく ' + ev + '秒', run(bigs, { lvl: 1.2, more: 1 }, 'spot', MIX, ev).w + '%');
for (const adv of [0.85, 1, 1.25]) console.log('大国・軍の差 ' + adv, run(bigs, { lvl: 1.2, more: 1, adv }, 'spot', MIX).w + '%');
}`, ctx);
