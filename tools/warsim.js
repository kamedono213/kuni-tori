// 街とりの 自動対戦: 同じ 始めの 兵で、うで前・兵器(札)の つかい方で 勝ちが どう かわるか。実行: node tools/warsim.js [回数]   SHORT=1 で 主な 表だけ
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, process, Math, JSON, Object, Array, Set, Map, String, Number, NN: +process.argv[2] || 200 }; vm.createContext(ctx);
for (const f of ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
// pol: none=何もしない rnd=でたらめ aim=手うすな街を ねらう spot=特別な街を 先に。cards=もっていく 札、cp: think=考えて 出す rnd=でたらめな 街・時に 出す
function play(opt, pol, cards = [], every = 1.6, cp = 'think') {
  const W = makeWar(opt); let nx = 1; if (opt.give != null) spotsOf(opt.c).forEach(([i]) => { W.N[i].own = opt.give; W.N[i].t = 8; }); cards = cards.slice();
  while (!W.over) { W.enemy(0.05); nx -= 0.05;
    if (nx <= 0) { nx = every; if (pol === 'rnd') W.random(1); else if (pol !== 'none') {
      const mk = opt.dodge && W.M.find(m => m.own === 2 && m.k === 'art' && W.N[m.i].own === 1); if (mk) { const a = W.N[mk.i], to = a.nb.map(k => W.N[k]).filter(n => n.own === 1)[0] || a.nb.map(k => W.N[k]).sort((x, y) => x.t - y.t)[0]; W.send([a.i], to.i, 1); nx = 0.4; }
      let i = -1; if (cp === 'rnd') { if (cards.length && W.cd[1] <= 0 && Math.random() < 0.25) { const L = W.N.filter(n => cards[0] === 'missile' ? n.own !== 1 : n.own === 1); const n = L[Math.floor(Math.random() * L.length)]; if (n && W.card(cards[0], 1, n.i)) i = 0; } } else i = cards.findIndex(k => W.think(k, 1));
      if (i >= 0) cards.splice(i, 1); else W.aim(1, { w: pol === 'spot' ? 1 : pol === 'skip' ? -3 : 0.5, cap: pol === 'wide' ? (W.count(1) > W.N.length * 0.6 || W.T > 50 ? 30 : -60) : 30, hold: pol === 'hold' ? 6 : 0, only: pol === 'dash' ? toCap(W) : null }); } }
    W.step(0.05); W.ev.length = 0; }
  return W;
}
function toCap(W) { const pv = new Map(), q = W.N.filter(n => n.own === 1).map(n => n.i); q.forEach(i => pv.set(i, -1)); while (q.length) { const k = q.shift(); if (k === W.capI()) break; W.N[k].nb.forEach(j => { if (!pv.has(j)) { pv.set(j, k); q.push(j); } }); } const s = new Set(); let z = W.capI(); while (z !== -1 && z != null) { s.add(z); z = pv.get(z); } return s; }
const pct = (a, n) => Math.round(a / n * 100), small = ['lu','sg','mt','gh','pt','fj','bt','ls'], mid = ['cl','no','pe','dz','vn','ke'], bigs = ['jp','id','fr','br','in','tr'], top3 = ['ru','us','cn'];
let ES = null; const run = (cs, o, pol, cards, ev, cp) => { let w = 0, ts = []; ES = { neu: 0, me: 0, two: 0, tn: 0, tm: 0 }; for (let i = 0; i < NN; i++) { const W = play(Object.assign({ c: cs[i % cs.length], adv: 1, pers: persOf(cs[i % cs.length]) }, o), pol, cards, ev, cp); if (W.win) w++; ts.push(W.T); ES.neu += W.es.neu; ES.me += W.es.me; ES.two += W.es.two; ES.tn += W.et.neu; ES.tm += W.et.me; } ts.sort((a, b) => a - b); return { w: pct(w, NN), md: Math.round(ts[NN >> 1]), to: pct(ts.filter(t => t >= 90).length, NN) }; };
const f1 = r => r.w + '%(' + r.md + '秒)';
const SET = [['小国 やさしい', small, { lvl: 0, ease: true }], ['はじめの 2〜5か国', small, { lvl: 0.15, pers: '' }], ['小国 ふつう', small, { lvl: 0.3, eu: ['tank'] }], ['ふつうの国 後半', mid, { lvl: 0.8, eu: ['tank', 'art'], elv: 1 }], ['大国', bigs, { lvl: 1.2, more: 1, boss: 1, eu: ['tank', 'art'], elv: 1 }], ['超大国', top3, { lvl: 1.8, more: 1, boss: 2, eu: ['tank', 'art', 'heli', 'tank'], elv: 2 }], ['超大国 むずかしい', top3, { lvl: 2.6, more: 1, boss: 2, eu: ['tank', 'art', 'heli', 'tank'], elv: 3 }]];
const MIX = ['tank', 'art', 'horse', 'medic'];
console.log('勝ち%(まんなかの 秒)  何もしない / でたらめ / 全部歩兵(札なし) / 騎兵1まい / 札4まい でたらめに出す / 札4まい 考えて出す');
for (const [nm, cs, o] of SET) console.log(nm, [['none'], ['rnd'], ['spot'], ['spot', ['horse']], ['spot', MIX, 'rnd'], ['spot', MIX]].map(([p, c, cp]) => f1(run(cs, o, p, c, 1.6, cp))).join(' / '));
console.log('人の 速さ(3秒に 1回)で 札4まい 考えて: ' + SET.map(([nm, cs, o]) => nm + ' ' + f1(run(cs, o, 'spot', MIX, 3))).join(' / '));
const M = [['ふつうの国', mid, SET[3][2]], ['大国', bigs, SET[4][2]], ['超大国', top3, SET[5][2]]];
console.log('札ごと(同じ 札 1まい / 2まい)の 勝ち% ' + M.map(m => m[0]).join(' | '));
for (const k of ['', 'tank', 'art', 'horse', 'heli', 'medic', 'eng', 'missile', 'supply']) console.log((k ? UNITS[k].name : '札なし').padEnd(8, '　'), M.map(([, cs, o]) => k ? run(cs, o, 'spot', [k]).w + ' / ' + run(cs, o, 'spot', [k, k]).w : run(cs, o, 'spot', []).w).join('  |  '));
console.log('てきの 動き(1戦あたり、ふつうの国 後半・全部歩兵で 相手): 白い街へ 送る / 自分の街へ 送る / 2か所から / 白い街を とった / 自分の街を とった');
for (const pe of ['', ...Object.keys(PERS)]) { run(mid, Object.assign({}, SET[3][2], { pers: pe }), 'spot', []); console.log('  ' + (pe ? PERS[pe].name : '性格なし'), [ES.neu, ES.me, ES.two, ES.tn, ES.tm].map(v => (v / NN).toFixed(1)).join(' / ')); }
if (!process.env.SHORT) {
console.log('じゃんけん(ふつうの国 後半): てきの 兵器を 戦車2つに した時 / 大砲2つに した時 の 勝ち%  札なし・戦車2・大砲2・騎兵2');
for (const eu of [['tank', 'tank'], ['art', 'art']]) console.log('  てき ' + eu.map(k => UNITS[k].name).join(''), [[], ['tank', 'tank'], ['art', 'art'], ['horse', 'horse']].map(c => run(mid, Object.assign({}, SET[3][2], { eu }), 'spot', c).w).join(' / '));
console.log('大国の 札を よける(札4まい): 大国・超大国・超大国むずかしい', SET.slice(4).map(([, cs, o]) => [false, true].map(d => run(cs, Object.assign({ dodge: d }, o), 'spot', MIX).w).join('→')).join(' / '));
const P = { dash: '首都へ まっすぐ', wide: '先に 街を ふやす', hold: '街を からに しない', aim: 'ねらう' };
for (const [nm, cs, o] of [['ふつうの国', mid, SET[3][2]], ['大国', bigs, SET[4][2]]]) for (const pe of Object.keys(PERS)) console.log('性格', nm, PERS[pe].name, Object.keys(P).map(p => P[p] + ' ' + f1(run(cs, Object.assign({}, o, { pers: pe }), p, MIX))).join(' / '), 'でたらめ', run(cs, Object.assign({}, o, { pers: pe }), 'rnd').w);
for (const wx of ['', ...Object.keys(WXFX)]) console.log('天気', wx ? WX[wx].name : 'なし', [['spot', []], ['spot', ['tank', 'horse']], ['spot', ['art', 'missile']], ['spot', ['heli', 'heli']], ['spot', ['medic', 'supply']]].map(([p, c]) => (c.map(k => UNITS[k].name).join('') || '札なし') + ' ' + run(mid.concat(bigs), Object.assign({}, SET[3][2], { wx }), p, c).w).join(' / '));
console.log('特別な街(ふつうの国/大国): 取りにいかない・先に取る');
console.log('  ' + M.slice(0, 2).map(([, cs, o]) => ['skip', 'spot'].map(p => run(cs, o, p, MIX).w).join('・')).join('  |  '));
for (const ev of [1, 1.6, 3, 5]) console.log('大国・操作の間かく ' + ev + '秒', run(bigs, SET[4][2], 'spot', MIX, ev).w + '%');
}`, ctx);
