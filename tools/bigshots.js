// 大きな国の 国旗の 見た目を 撮る。実行: node tools/bigshots.js [URL]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const URL = process.argv[2] || 'http://localhost:5431/';
(async () => {
  for (const eng of ['chromium', 'webkit']) {
    const b = await pw[eng].launch(), p = await (await b.newContext({ viewport: { width: 760, height: 412 } })).newPage();
    await p.goto(URL); await p.waitForTimeout(600);
    await p.evaluate(f => { S.g = newGame('jp', 'red', 1, 'normal'); save(); mapScreen(null, f); }, process.env.F || 'kz'); await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelector('#zo').click()); await p.evaluate(() => document.querySelector('#zo').click()); await p.waitForTimeout(800);
    await p.screenshot({ path: `${__dirname}/../shots/big-${process.env.F || "world"}-${eng}.png` });
    await b.close();
  }
})();
