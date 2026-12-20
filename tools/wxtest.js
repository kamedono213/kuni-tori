// 天気(ふぶき・台風・スコール など)を ためす。実行: node tools/serve.js の あとで node tools/wxtest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [eng, w, h] of [['webkit', 375, 553], ['webkit', 667, 330]]) {
    const b = await pw[eng].launch(), p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:5431/'); await p.waitForTimeout(800);
    const log = [];
    // 季節: 1月は ロシアに ふぶき が おきうる、8月は おきない。8月は 日本に 台風が おきうる
    const r = await p.evaluate(() => { S.g = newGame('fi', 'red', 1, 'normal'); S.g.own = {}; save(); const cnt = (m, c, k) => { window.NOW_MONTH = m; let n = 0; for (let i = 0; i < 300; i++) { S.g.wx = {}; rollWeather(); if (S.g.wx[c] && S.g.wx[c].k === k) n++; } return n; }; return { ruJan: cnt(1, 'ru', 'snow'), ruAug: cnt(8, 'ru', 'snow'), jpAug: cnt(8, 'jp', 'storm'), jpJan: cnt(1, 'jp', 'storm'), arJul: cnt(7, 'ar', 'snow'), arJan: cnt(1, 'ar', 'snow') }; });
    log.push('季節:' + (r.ruJan > 10 && !r.ruAug && r.jpAug > 10 && !r.jpJan && r.arJul > 10 && !r.arJan ? 'OK' : 'NG ' + JSON.stringify(r)));
    // 台風で 船が 出せない
    const st = await p.evaluate(() => { S.g.wx = {}; const a = attackable().get('ee'); S.g.wx.ee = { k: 'storm', t: 2 }; const b = attackable().get('ee'); return [a, b]; });
    log.push('台風で船なし:' + (st[0] === 'sea' && st[1] !== 'sea' ? 'OK' : 'NG ' + st));
    // 地図の マーク・ぐんびの 説明
    await p.evaluate(() => { S.g.wx = { ru: { k: 'snow', t: 2 }, se: { k: 'squall', t: 2 }, no: { k: 'fog', t: 3 } }; S.g.army.heli = 3; S.g.army.jet = 2; save(); mapScreen(null, 'fi'); });
    await p.waitForTimeout(1200); await p.screenshot({ path: `shots/wx-map-${w}.png` });
    await p.evaluate(() => shopScreen('ru')); await p.waitForTimeout(600); await p.screenshot({ path: `shots/wx-shop-${w}.png` });
    log.push('ぐんびに天気:' + (await p.isVisible('.wxt') ? 'OK' : 'NG'));
    // スコール: ひこうきが 出せない
    await p.evaluate(() => fight('se', foeOf('se'), false)); await p.waitForTimeout(1500);
    log.push('スコール:' + (await p.evaluate(() => { const b = document.querySelector('.ub[data-t=heli]'); return b && b.classList.contains('no'); }) ? 'OK' : 'NG'));
    await p.screenshot({ path: `shots/wx-squall-${w}.png` });
    await p.evaluate(() => { cleanup(); fight('ru', foeOf('ru'), false); }); await p.waitForTimeout(4000);
    await p.screenshot({ path: `shots/wx-snow-${w}.png` });
    log.push('ふぶき表示:' + (await p.isVisible('.wxb') ? 'OK' : 'NG'));
    console.log(eng, `${w}x${h}`, log.join(' '), 'エラー', errs.join('|') || 'なし');
    await b.close();
  }
})();
