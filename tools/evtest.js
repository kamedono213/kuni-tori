// イベント(あらし・どうめい・たからばこ)を 指タップで ためす。実行: node tools/evtest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [eng, w, h] of [['webkit', 375, 553], ['webkit', 667, 330]]) {
    const b = await pw[eng].launch(), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:5431/'); await p.waitForTimeout(800);
    await p.evaluate(() => { S.g = newGame('de', 'blue', 1, 'normal'); S.g.own = {}; S.g.coins = 5000; S.g.battles = 5; save(); mapScreen(); });
    await p.waitForTimeout(800);
    const log = [];
    // あらし
    await p.evaluate(() => { eventModal({ k: 'storm' }, 'de', 50); }); await p.waitForTimeout(400);
    await p.screenshot({ path: `shots/ev-storm-${w}.png` }); await p.tap('#askY'); await p.waitForTimeout(700);
    const st = await p.evaluate(() => ({ storm: G().storm, sea: [...attackable().values()].filter(v => v === 'sea').length, btn: document.getElementById('list').textContent }));
    log.push('あらし:' + (st.storm === 1 && st.sea === 0 && st.btn.includes('あらし') ? 'OK' : 'NG ' + JSON.stringify(st)));
    // バトル1回(負け扱い)で あらしが おわる
    await p.evaluate(() => applyResult('pl', foeOf('pl'), { win: false, deadL: {}, deadR: {} }, false));
    log.push('あらし おわり:' + (await p.evaluate(() => !G().storm && [...attackable().values()].includes('sea')) ? 'OK' : 'NG'));
    // どうめい
    const ev = await p.evaluate(() => { let e = null; for (let i = 0; i < 200 && (!e || e.k !== 'ally'); i++) e = pickEvent(); return e; });
    await p.evaluate(e => { eventModal(e, 'de', 50); }, ev); await p.waitForTimeout(400);
    await p.screenshot({ path: `shots/ev-ally-${w}.png` });
    const c0 = await p.evaluate(() => G().coins); await p.tap('#askY'); await p.waitForTimeout(500);
    if (await p.isVisible('#askY')) { await p.screenshot({ path: `shots/ev-ally2-${w}.png` }); await p.tap('#askY'); await p.waitForTimeout(500); }
    log.push('どうめい:' + (ev && await p.evaluate(([e, c0]) => mine(e.c) && G().coins <= c0 - e.cost + 2000, [ev, c0]) ? 'OK ' + ev.c + ' ' + ev.cost : 'NG'));
    // ことわる
    const ev2 = await p.evaluate(() => { let e = null; for (let i = 0; i < 200 && (!e || e.k !== 'ally'); i++) e = pickEvent(); return e; });
    await p.evaluate(e => { eventModal(e, 'de', 50); }, ev2); await p.waitForTimeout(400); await p.tap('#askN'); await p.waitForTimeout(500);
    log.push('ことわる:' + (await p.evaluate(e => !mine(e.c), ev2) ? 'OK' : 'NG'));
    // たからばこ
    const c1 = await p.evaluate(() => G().coins);
    await p.evaluate(() => { eventModal({ k: 'gift', coins: 120 }, 'de', 50); }); await p.waitForTimeout(400);
    await p.screenshot({ path: `shots/ev-gift-${w}.png` }); await p.tap('#askY'); await p.waitForTimeout(500);
    log.push('たからばこ:' + ((await p.evaluate(() => G().coins)) === c1 + 120 ? 'OK' : 'NG'));
    await p.screenshot({ path: `shots/ev-map-${w}.png` });
    console.log(eng, `${w}x${h}`, log.join(' '), 'エラー:', errs.length ? errs.join(' / ') : 'なし');
    await b.close();
  }
})();
