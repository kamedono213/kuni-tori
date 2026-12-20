// 197か国 ぜんぶの 戦場が ひらくか(街が 画面の 中・道が つながる・エラーなし)、前の版の きろく・まもる バトル。実行: node tools/alltest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [w, h] of [[412, 760], [375, 553], [667, 330]]) {
    const b = await pw.webkit.launch(), p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.__noLesson = true; }); await p.goto('http://localhost:5431/'); await p.waitForTimeout(800);
    // Ver2.1 の ころの きろく(cards なし・いまは 買えない 兵器・首都の とちゅう)
    const old = await p.evaluate(() => { const a = { inf: 40, tank: 3, horse: 5, jet: 2, ship: 1, elite: 4 }; S.g = { me: 'pt', color: 'blue', diff: 1, mode: 'normal', own: { es: 'pt', fr: 'pt' }, coins: 777, army: a, lv: { inf: 3 }, hurt: {}, wins: 5, battles: 6, start: 1, deck: ['inf', 'ship'], st: { sea: 1 }, siege: { de: 1 }, cont: {}, ach: { own5: 1 }, wx: { ru: { k: 'snow', t: 2 } }, peak: 900 }; save(); S = fillSave(JSON.parse(localStorage.getItem('kunitori-v1'))); mapScreen(); shopScreen('de'); return [G().coins, G().army.ship, myCount(), cardsNow().join()]; });
    await p.waitForTimeout(500); const shop = await p.evaluate(() => [...document.querySelectorAll('.urow')].map(e => e.querySelector('b').textContent.trim()).join('/'));
    const bad = await p.evaluate(async () => { const bad = []; for (const c of CT) { if (c.c === 'pt') continue; fight(c.c, foeOf(c.c), false); await new Promise(r => setTimeout(r, 45)); const r = document.querySelector('.wcv').getBoundingClientRect(), P = WARDBG.P(), W = WARDBG.W; let md = 1e9; P.forEach((a, i) => P.forEach((b, j) => { if (i < j) md = Math.min(md, Math.hypot(a[0] - b[0], a[1] - b[1])); })); const s = new Set([0]), q = [0]; while (q.length) W.N[q.pop()].nb.forEach(k => { if (!s.has(k)) { s.add(k); q.push(k); } }); if (s.size !== P.length || md < 40 || P.some(q => q[0] < 14 || q[1] < 20 || q[0] > r.width - 14 || q[1] > r.height - 20)) bad.push(c.n + Math.round(md)); } return bad; });
    await p.evaluate(() => { S.g.mode = 'invade'; invasion({ target: 'es', attacker: 'ma' }, 'es'); }); await p.waitForTimeout(300); await p.tap('#askY'); await p.waitForTimeout(900);
    const df = await p.evaluate(() => [WARDBG.W.N[0].own, document.querySelector('#whint').textContent]); await p.screenshot({ path: `shots/war-defend-${w}.png` });
    console.log(w + 'x' + h, '前の きろく', JSON.stringify(old), shop, '/ だめな 国', bad.join(' ') || 'なし', '/ まもる', JSON.stringify(df), errs.join('|') || 'エラーなし'); await b.close();
  }
})();
