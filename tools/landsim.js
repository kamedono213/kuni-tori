// 197か国 ぜんぶの 戦場の むずかしさ: 同じ 強さの てきで 何% 勝てるか。きょくたんな 国を さがす。実行: node tools/landsim.js [1か国の 回数]
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, Math, JSON, Object, Array, Set, Map, String, Number, NN: +process.argv[2] || 40 }; vm.createContext(ctx);
for (const f of ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
{ const R = CT.map(({ c, n }) => { let w = 0, ts = []; for (let i = 0; i < NN; i++) { const W = makeWar({ c, lvl: 0.5, more: BY[c].tier > 1 ? 1 : 0, adv: 1 }), cards = ['tank', 'art']; let nx = 1; while (!W.over) { W.enemy(0.1); nx -= 0.1; if (nx <= 0) { nx = 2; const i = cards.findIndex(k => W.think(k, 1)); if (i >= 0) cards.splice(i, 1); else W.aim(1, { w: 1 }); } W.step(0.1); W.ev.length = 0; } if (W.win) w++; ts.push(W.T); } ts.sort((a, b) => a - b); return { n, c, w: Math.round(w / NN * 100), t: Math.round(ts[NN >> 1]), k: CITY[c][3].length, s: spotsOf(c).map(s => s[1]).join('+') || 'なし' }; });
const A = a => Math.round(a.reduce((s, x) => s + x, 0) / a.length);
for (const key of ['k', 's']) { const g = {}; R.forEach(r => (g[r[key]] = g[r[key]] || []).push(r)); console.log(Object.keys(g).map(k => k + ': ' + g[k].length + 'か国 ' + A(g[k].map(r => r.w)) + '% ' + A(g[k].map(r => r.t)) + '秒').join(' / ')); }
R.sort((a, b) => a.w - b.w); console.log('むずかしい', R.slice(0, 25).map(r => r.n + r.w + '%(' + r.k + r.s + ')').join(' ')); console.log('かんたん', R.slice(-12).map(r => r.n + r.w + '%(' + r.k + r.s + ')').join(' '));
}`, ctx);
