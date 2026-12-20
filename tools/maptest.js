// 地図: 国の カードが ほかの ボタンと かぶらないか・ポルトガルの 領土が 国旗に 見えるか・全画面。実行: node tools/maptest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [eng, w, h] of [['chromium', 412, 760], ['webkit', 375, 553], ['webkit', 667, 330], ['chromium', 870, 400], ['webkit', 430, 740]]) {
    const b = await pw[eng].launch(), cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: eng === 'chromium', deviceScaleFactor: 2 }), p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:5431/'); await p.waitForTimeout(600);
    await p.evaluate(() => { S.g = newGame('pt', 'red', 1, 'normal'); ['es', 'gh', 'ci', 'ma', 'tg', 'bj', 'br', 'cv'].forEach(c => { S.g.own[c] = 'pt'; }); S.g.wx = { cu: { k: 'storm', t: 2 } }; save(); mapScreen(); }); await p.waitForTimeout(900);
    await p.screenshot({ path: `shots/map-pt-${w}.png` });
    const out = [];
    for (const c of ['dz', 'cu', 'us', 'cd', 'vc']) {
      await p.evaluate(c => { document.getElementById('list').click(); const r = document.querySelector(`.lrow[data-c="${c}"]`); if (r) r.click(); else document.getElementById('lx').click(); }, c); await p.waitForTimeout(350);
      const o = await p.evaluate(() => { const k = document.getElementById('card'); if (k.hidden) return 'なし'; const a = k.getBoundingClientRect(); const hit = [...document.querySelectorAll('.hud *, .zoomb .btn, .listb, .nextu')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; }).map(e => e.id || e.className); const wrap = [...k.querySelectorAll('small')].filter(e => e.getBoundingClientRect().height > 30).length; return (hit.length ? 'かぶり:' + hit : 'OK') + (a.right > innerWidth || a.bottom > innerHeight ? ' はみ出し' : '') + (wrap ? ' 2行' + wrap : ''); }); out.push(c + ' ' + o);
      if (c === 'dz' || c === 'us') await p.screenshot({ path: `shots/map-card-${c}-${w}.png` });
    }
    await p.tap('#quit').catch(() => {}); await p.waitForTimeout(300); const fs = await p.evaluate(() => !!document.fullscreenElement);
    await p.evaluate(() => { const d = document.getElementById('leave-confirm'); if (d) d.remove(); S.g.coins = 3000; shopScreen('dz'); }); await p.waitForTimeout(400); await p.screenshot({ path: `shots/shop-${w}.png` });
    const so = await p.evaluate(() => [...document.querySelectorAll('.urow,.vs,.btn')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2); }).map(e => e.className + e.textContent.slice(0, 8)));
    console.log(eng, w + 'x' + h, out.join(' / '), '全画面', fs, 'ぐんび はみ出し', so.join('|') || 'なし', errs.join('|') || 'エラーなし'); await b.close();
  }
})();
