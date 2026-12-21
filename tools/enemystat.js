// てきが 1戦の 間に 白い 街・自分の 街を 何回 とりに 来たか(版の くらべ用)。実行: node tools/enemystat.js [src の フォルダ] [回数]
const fs = require('fs'), path = require('path'), vm = require('vm'), SRC = process.argv[2] || path.join(__dirname, '../src'), NN = +process.argv[3] || 300;
const ctx = { console, Math, JSON, Object, Array, Set, Map, String, Number }; vm.createContext(ctx);
for (const f of ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js']) vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
ctx.NN = NN;
vm.runInContext(`
const mid = ['cl','no','pe','dz','vn','ke'], small = ['lu','sg','mt','gh','pt','fj','bt','ls'];
for (const [nm, cs, o] of [['小国 ふつう', small, { lvl: 0.3, eu: ['tank'] }], ['ふつうの国 後半', mid, { lvl: 0.8, eu: ['tank', 'art'] }]]) for (const pe of ['', 'rush', 'keep', 'sly']) {
  const S = { sn: 0, sm: 0, tn: 0, tm: 0, T: 0, w: 0 };
  for (let i = 0; i < NN; i++) {
    const c = cs[i % cs.length], W = makeWar(Object.assign({ c, adv: 1, pers: pe }, o)), send = W.send; let nx = 1;
    W.send = (s, d, own, k) => { const r = send(s, d, own, k); if (r && own === 2) S[W.N[d].own === 0 ? 'sn' : 'sm']++; return r; };
    while (!W.over) { W.enemy(0.05); nx -= 0.05; if (nx <= 0) { nx = 1.6; W.aim(1, { w: 1 }); } W.step(0.05); for (const e of W.ev) if (e.k === 'take' && e.own === 2) S[e.prev ? 'tm' : 'tn']++; W.ev.length = 0; }
    S.T += W.T; if (W.win) S.w++;
  }
  console.log(nm, pe || '性格なし', '白い街へ 送る', (S.sn / NN).toFixed(1), '自分の街へ 送る', (S.sm / NN).toFixed(1), '白い街を とった', (S.tn / NN).toFixed(1), '自分の街を とった', (S.tm / NN).toFixed(1), '1戦', Math.round(S.T / NN) + '秒', '自分の勝ち', Math.round(S.w / NN * 100) + '%');
}`, ctx);
