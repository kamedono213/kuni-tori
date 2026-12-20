// 全画面の とき(カメラの 穴・丸い 角の よはく あり)に、画面から はみ出さないか 全部の 画面で 見る。先に build-pages と serve
// 実行: node tools/insettest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const URL = process.env.URL || 'http://localhost:5431/';
(async () => {
  const b = await pw.chromium.launch(); let ng = 0;
  for (const [w, h, ins] of [[412, 893, { top: 38 }], [412, 760, { top: 38, bottom: 24 }], [375, 667, { top: 44, bottom: 34 }], [893, 412, { left: 38 }], [667, 375, { left: 44, right: 44, bottom: 21 }], [412, 760, {}]]) {
    const cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await cx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); const cdp = await cx.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: ins }); await p.addInitScript(() => { window.__noLesson = true; }); await p.goto(URL); await p.waitForTimeout(800);
    const I = Object.assign({ top: 0, bottom: 0, left: 0, right: 0 }, ins);
    const scr = {
      title: () => titleScreen(), setup: () => setupScreen(),
      pick: () => setupScreen(), // 出てから 「国を えらぶ」を 押す
      map: () => { S.g = newGame('pt', 'red', 1, 'normal'); S.g.army = { inf: 30, tank: 2, art: 1, heli: 1 }; fixG(S.g); save(); mapScreen(); },
      shop: () => shopScreen(), war: () => fight('jp', foeOf('jp'), false) };
    for (const k in scr) {
      await p.evaluate(`(${scr[k]})()`); if (k === 'pick') { await p.waitForSelector('#go'); await p.evaluate(() => document.querySelector('#go').click()); await p.waitForSelector('.mapcv'); } await p.waitForTimeout(900);
      if (k === 'pick' || k === 'map') for (const [fx, fy] of [[.5,.5],[.4,.5],[.6,.45],...[.3,.38,.46,.54,.62,.7].flatMap(y => [.15,.3,.45,.6,.75].map(x => [x, y]))]) { if (await p.isVisible('#card')) break; await p.touchscreen.tap(w * fx, h * fy); await p.waitForTimeout(350); }
      const r = await p.evaluate(({ I, k }) => {
        const fixed = ['pick', 'map', 'war'].includes(k), pad = parseFloat(getComputedStyle(document.documentElement).paddingTop);
        const bad = [...document.querySelectorAll('#app button, #app .card, .mapbox, .wstage')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < I.left - 1 || r.right > innerWidth - I.right + 1 || (fixed && (r.top < I.top - 1 || r.bottom > innerHeight - I.bottom + 1))); }).map(e => e.id || e.className);
        return { pad, over: document.documentElement.scrollHeight - innerHeight, ox: document.documentElement.scrollWidth - innerWidth, fixed, bad, card: !!document.querySelector('.card:not([hidden])') };
      }, { I, k });
      const bad = ((k === 'pick' || k === 'map') && !r.card) || r.pad !== I.top || r.ox > 0 || r.bad.length || (r.fixed && r.over > 0); if (bad) ng++;
      console.log(bad ? 'NG' : 'ok', `${w}x${h}`, JSON.stringify(ins), k, JSON.stringify(r)); await p.screenshot({ path: `shots/ins-${w}x${h}-${k}.png` });
    }
    if (errs.length) { ng++; console.log('エラー', errs.join('|')); } await cx.close();
  }
  await b.close(); console.log('NG', ng);
})();
