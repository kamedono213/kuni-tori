// 古い サービスワーカーが 入った ブラウザで、新しい 版が とどくか たしかめる。
// 1回目: node tools/swcheck.js open(いまの 版を 入れる) → 公開しなおす → 2回目: node tools/swcheck.js check
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const URL = 'https://kamedono213.github.io/kuni-tori/';
(async () => {
  const c = await pw.chromium.launchPersistentContext('C:/Users/user/AppData/Local/Temp/kunitori-swprof', { viewport: { width: 412, height: 760 } });
  const p = c.pages()[0] || await c.newPage();
  await p.goto(URL); await p.waitForTimeout(4000);
  if (process.argv[2] === 'check') { await p.reload(); await p.waitForTimeout(5000); }
  const r = await p.evaluate(async () => ({ ver: (document.querySelector('.ver') || {}).textContent || '(なし)', caches: await caches.keys(), sw: !!navigator.serviceWorker.controller, title: !!document.querySelector('.title') }));
  console.log(JSON.stringify(r)); await c.close();
})();
