// 新しい バトル・ぐんび・地図を 4サイズで 写真に とる(はみ出し・エラーも 見る)。実行: node tools/btest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [eng, w, h] of [['webkit', 375, 553], ['chromium', 412, 760], ['webkit', 667, 330], ['chromium', 870, 400]]) {
    const b = await pw[eng].launch(), p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:5431/'); await p.waitForTimeout(800);
    await p.evaluate(() => { S.g = newGame('fr', 'blue', 1, 'normal'); S.g.own = {}; ['de', 'be', 'nl', 'ch', 'it', 'es'].forEach(c => S.g.own[c] = 'fr'); Object.assign(S.g.army, { inf: 60, tank: 12, art: 5, horse: 10, bike: 8, heli: 3, medic: 2, ship: 3, jet: 2, elite: 6 }); S.g.coins = 3000; S.g.st.sea = 2; save(); mapScreen(); });
    await p.waitForTimeout(1200); await p.screenshot({ path: `shots/n-map-${w}.png` });
    await p.evaluate(() => shopScreen('gb')); await p.waitForTimeout(800); await p.screenshot({ path: `shots/n-shop-${w}.png` });
    await p.tap('.dk[data-t=heli]'); await p.waitForTimeout(200);
    const dk = await p.evaluate(() => G().deck.join(','));
    await p.tap('#fight'); await p.waitForTimeout(1500);
    for (const t of ['heli', 'inf', 'tank', 'ship']) { if (await p.$(`.ub[data-t=${t}]`)) await p.tap(`.ub[data-t=${t}]`); await p.waitForTimeout(400); }
    await p.tap('#auto'); await p.waitForTimeout(9000); await p.screenshot({ path: `shots/n-battle-${w}.png` });
    const ov = await p.evaluate(() => [...document.querySelectorAll('button,.bstage')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map(e => e.id || e.className));
    console.log(eng, `${w}x${h}`, 'deck', dk, 'はみ出し', ov.join(',') || 'なし', 'エラー', errs.join('|') || 'なし');
    await b.close();
  }
})();
