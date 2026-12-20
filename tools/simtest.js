// 通しプレイ: 世界統一までに 何戦・何敗か を 画面なしで はかる。うで前は「ねらう(1.6秒に 1回)」と「でたらめ」。実行: node tools/simtest.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, Math, JSON, Object, Array, Date, Set, Map, String, Number }; vm.createContext(ctx);
for (const f of ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(`
save = () => {};
function fightSim(c, f, pol) {
  const g = G(), W = makeWar(warSetup(c, f, false)), cards = cardsNow(); let nx = 1;
  while (!W.over) { W.enemy(0.05); nx -= 0.05; if (nx <= 0) { nx = 1.6; if (pol === 'aim') { if (W.T > 12 && cards.includes('art')) { const t = W.N.filter(n => n.own === 2).sort((a, b) => b.t - a.t)[0]; if (t) { W.art(t.i); cards.splice(cards.indexOf('art'), 1); } } W.aim(1); } else W.random(1); } W.step(0.05); W.ev.length = 0; }
  const a = W.sum(1), b = W.sum(2), lr = W.lost[1] / (W.lost[1] + a + 1), kr = W.lost[2] / (W.lost[2] + b + 1), dL = {}, dR = {};
  for (const t of ['inf', 'elite']) dL[t] = Math.round((g.army[t] || 0) * 0.3 * lr); for (const t of UT) dR[t] = Math.round((f.army[t] || 0) * (W.win ? 0.85 : 0.7 * kr));
  return { win: W.win, deadL: dL, deadR: dR, t: W.T };
}
for (const pol of ['aim', 'rnd']) for (const me of ['lu', 'jp']) for (const d of [0, 1, 2]) {
  S.g = newGame(me, 'red', d, 'normal'); let lose = 0, sur = 0, st = 0, mx = 0, n = 0, big = 0, sec = 0, first = 0;
  for (; n < 1500 && myCount() < CT.length; n++) {
    const g = G(); for (const t of CARDS) if (unlocked(t) && (g.army[t] || 0) < 2) buy(t, 1); while (g.coins > 150) if (!buy('inf', 10)) break;
    const at = [...attackable().keys()].map(c => ({ c, f: foeOf(c) })).sort((a, b) => a.f.V - b.f.V)[0], od = oddsOf(at.f.V, at.f.tier);
    const res = od.k === 0 ? { win: true, surrender: true, deadL: {}, deadR: {}, t: 0 } : fightSim(at.c, at.f, pol); if (od.k === 0) sur++; sec += res.t;
    applyResult(at.c, at.f, res, false); if (!res.win) { lose++; st++; mx = Math.max(mx, st); if (n < 10) first++; if (at.f.tier > 1) big++; } else st = 0;
  }
  console.log(pol, me, DIFF[d].name, '国', myCount(), '戦', n, '負け', lose, '(大国で', big + ')', 'はじめの10戦の負け', first, '連敗max', mx, 'こうさん', sur, 'バトル合計', Math.round(sec / 60) + '分');
}`, ctx);
