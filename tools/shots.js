// 画面を 3つの 大きさで 撮る・はみ出しを 数える。実行: node tools/shots.js [webkit]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const eng = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
const URL = process.argv[3] || 'http://localhost:5431/';
const SIZES = [[667, 330], [870, 400], [375, 553], [412, 760]];
(async () => {
  const b = await eng.launch();
  for (const [w, h] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: eng !== pw.webkit ? true : true });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(URL); await p.waitForTimeout(800);
    const over = async name => {
      const r = await p.evaluate(() => { const H = innerHeight, W = innerWidth; return { sh: document.documentElement.scrollHeight - H, bad: [...document.querySelectorAll('button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.bottom > H + 1 || r.right > W + 1 || r.left < -1); }).map(e => e.id || e.textContent.slice(0, 8)) }; });
      await p.screenshot({ path: path.join(OUT, `${name}-${w}x${h}.png`) });
      console.log(w + 'x' + h, name, 'はみ出し', r.sh > 1 ? r.sh + 'px' : 'なし', r.bad.length ? 'ボタン外: ' + r.bad.join(',') : '');
    };
    await over('title');
    await p.evaluate(() => { S.g = null; setupScreen(); }); await p.waitForTimeout(200); await over('setup');
    await p.evaluate(() => { pickStart({ color: 'blue', diff: 1, mode: 'normal' }); }); await p.waitForTimeout(1500); await over('pick');
    await p.evaluate(() => { S.g = newGame('fr', 'blue', 1, 'normal'); ['be', 'es', 'de', 'it', 'ch', 'lu', 'ad', 'mc', 'nl', 'gb', 'ma', 'dz'].forEach(c => S.g.own[c] = 'fr'); save(); mapScreen('テスト'); }); await p.waitForTimeout(1800); await over('map');
    await p.evaluate(() => document.querySelector('#list').click()); await p.waitForTimeout(300); await over('list');
    await p.evaluate(() => document.querySelector('.lrow').click()); await p.waitForTimeout(600); await over('card');
    await p.evaluate(() => shopScreen('pl')); await p.waitForTimeout(300); await over('shop');
    await p.evaluate(() => fight('pl', foeOf('pl'), true)); await p.waitForTimeout(6000); await over('battle');
    console.log('  エラー', errs.length ? errs.join(' | ') : 'なし');
    await c.close();
  }
  await b.close();
})();
