// 天気 7つ: じゅんびの 画面・地図の カード・バトルの 画面。つかえない 札が おせないか。先に serve。実行: node tools/wxtest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [eng, w, h] of [['chromium', 412, 760], ['webkit', 375, 553], ['webkit', 667, 330]]) {
    const b = await pw[eng].launch(), p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 2 })).newPage(), errs = [], log = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.__noLesson = true; }); await p.goto('http://localhost:5431/'); await p.waitForTimeout(700);
    for (const k of ['snow', 'sand', 'rain', 'storm', 'heat', 'fog', 'squall']) {
      await p.evaluate(k => { S.g = newGame('pt', 'red', 1, 'normal'); CARDS.forEach(t => { S.g.army[t] = 2; }); CT.slice(60, 70).forEach(c => { S.g.own[c.c] = 'pt'; }); delete S.g.own.fr; S.g.own.es = 'pt'; S.g.cards = { sand: ['art', 'missile', 'tank', 'medic'], rain: ['tank', 'horse', 'art', 'medic'] }[k] || ['heli', 'tank', 'art', 'medic']; S.g.cardSet = true; fixG(S.g); S.g.wx = { fr: { k, t: 2 } }; mapScreen(); }, k);
      if (k === 'snow') { await p.waitForTimeout(700); await p.evaluate(() => { lastFocus = 'fr'; shopScreen('fr'); }); await p.waitForTimeout(300); await p.tap('#back'); await p.waitForTimeout(500); }
      await p.evaluate(() => shopScreen('fr')); await p.waitForTimeout(300); await p.screenshot({ path: `shots/wx-prep-${k}-${w}.png` });
      const fit = await p.evaluate(() => { const r = document.querySelector('#fight').getBoundingClientRect(), v = document.querySelector('.vs').getBoundingClientRect(); return r.bottom <= Math.min(innerHeight, v.bottom) && document.querySelector('.vs').scrollHeight <= v.height + 2; });
      await p.tap('#fight'); await p.waitForTimeout(900); await p.evaluate(() => { WARDBG.W.cd[1] = 0; }); await p.waitForTimeout(150); await p.screenshot({ path: `shots/wx-${k}-${w}.png` });
      const ng = await p.evaluate(() => WARDBG.cards.findIndex(c => !WARDBG.W.can(c))); let v = true; if (ng >= 0) { await p.tap(`.wcard[data-i="${ng}"]`); v = !(await p.$('.wcard.on')); }
      const on = await p.evaluate(k => !!document.querySelector('.wsky') && Object.keys(WARDBG.W.fx).join() === Object.keys(WXFX[k]).join(), k), need = ['sand', 'rain', 'storm', 'squall'].includes(k); if (!on || need !== (ng >= 0)) v = false; // 天気が ほんとうに きいているか(8か国からしか おきない)
      log.push(k + (fit ? '' : ' じゅんびNG') + (v ? ':OK' : ':NG'));
    }
    console.log(eng, w + 'x' + h, log.join(' '), 'エラー', errs.join('|') || 'なし'); await b.close();
  }
})();
