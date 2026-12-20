// 札 8つと 空港を、本物の 指の 動きで つかって ききめを たしかめる。じゅんびの 画面(札 えらび)の 絵も とる。先に serve。実行: node tools/cardtest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  for (const [eng, w, h] of [['chromium', 412, 760], ['webkit', 375, 553], ['webkit', 667, 330], ['chromium', 870, 400]]) {
    const b = await pw[eng].launch(), cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: eng === 'chromium', deviceScaleFactor: 2 }), p = await cx.newPage(), errs = [], log = [];
    p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.__noLesson = true; }); await p.goto('http://localhost:5431/'); await p.waitForTimeout(700);
    const ok = (n, v) => log.push(n + ':' + (v ? 'OK' : 'NG'));
    const ui = sel => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel), at = i => p.evaluate(i => { const r = document.querySelector('.wcv').getBoundingClientRect(), q = WARDBG.P()[i]; return [q[0] + r.left, q[1] + r.top]; }, i);
    const tapXY = q => p.touchscreen.tap(q[0], q[1]), drag = async (a, z) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...z, { steps: 8 }); await p.mouse.up(); };
    // じゅんび: 札を えらぶ → 組が のこる
    await p.evaluate(() => { S.g = newGame('pt', 'red', 1, 'normal'); const a = S.g.army; a.inf = 30; CARDS.forEach(t => { a[t] = 2; }); S.g.own.es = 'pt'; S.g.own.ma = 'pt'; S.g.coins = 900; fixG(S.g); save(); shopScreen('fr'); });
    await p.waitForTimeout(600); await p.screenshot({ path: `shots/prep-${w}.png` });
    ok('組4まい', (await p.locator('.hs[data-i]').count()) === 4); await p.tap('.hs[data-i="0"]'); await p.waitForTimeout(200); ok('はずす', (await p.locator('.hs[data-i]').count()) === 3);
    await p.locator('.ck[data-t="missile"][data-d="1"]').scrollIntoViewIfNeeded(); await p.tap('.ck[data-t="missile"][data-d="1"]'); await p.waitForTimeout(200); const set = await p.evaluate(() => { shopScreen('it'); return cardsNow().join(); }); ok('つぎも同じ組(' + set + ')', /missile/.test(set));
    ok('はみ出し', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#fight,.hs')].every(e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && !(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== e && !e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))); })));
    for (const k of ['tank', 'art', 'horse', 'heli', 'medic', 'eng', 'missile', 'supply']) {
      await p.evaluate(k => { const f = foeOf('fr'); battleScreen({ me: 'pt', foe: 'fr', setup: warSetup('fr', f, false), cards: [k, 'tank'], army: G().army, en: f, terrain: null, myCol: 'red', done() {} }); WARDBG.W.enemy = () => {}; }, k); await p.waitForTimeout(500);
      if (k === 'tank') { await tapXY(await ui('.wcard')); ok('まち時間', await p.isVisible('.wcd') && !(await p.$('.wcard.on'))); await p.screenshot({ path: `shots/card-wait-${w}.png` }); }
      const s = await p.evaluate(() => { const W = WARDBG.W; W.cd[1] = 0; const me = W.N.find(n => n.own === 1), nb = W.N[me.nb[0]]; nb.own = 2; nb.t = 30; me.t = 40; return { me: me.i, nb: nb.i, far: 0 }; }); await p.waitForTimeout(150);
      await tapXY(await ui('.wcard')); await p.waitForTimeout(150);
      const tg = await p.evaluate(k => CARD[k].tg, k); if (tg === 'send') await drag(await at(s.me), await at(k === 'heli' ? s.far : s.nb)); else if (tg !== 'now') await tapXY(await at(tg === 'foe' ? s.nb : s.me));
      await p.waitForTimeout(k === 'missile' ? 1500 : 450); await p.screenshot({ path: `shots/card-${k}-${w}.png` }); if (k === 'missile') { await p.waitForFunction(() => !WARDBG.W.M.length, null, { timeout: 15000 }); await p.waitForTimeout(60); }
      const r = await p.evaluate(s => { const W = WARDBG.W, g = W.G[0]; return { me: W.N[s.me].t, nb: W.N[s.nb].t, fort: W.N[s.me].fort, boost: W.boost[1], g: g && [g.kind, g.fly, g.pw, g.n0], used: document.querySelector('.wcard').disabled }; }, s);
      ok(k, r.used && ({ tank: r.g && r.g[2] > 1, art: r.nb < 18, horse: r.g && r.g[3] > 35, heli: r.g && r.g[1], medic: r.me > 45, eng: r.fort, missile: r.nb < 22, supply: r.boost > 0 })[k]);
    }
    // 空港から となりでない 街へ
    const a = await p.evaluate(() => { const c = Object.keys(CITY).find(c => spotsOf(c).some(s => s[1] === 'air' && !CITY[c][4].some(e => (e[0] === s[0] && e[1] === 0) || (e[1] === s[0] && e[0] === 0)))), f = foeOf(c); battleScreen({ me: 'pt', foe: c, setup: warSetup(c, f, false), cards: [], army: G().army, en: f, terrain: null, myCol: 'red', done() {} }); const W = WARDBG.W; W.enemy = () => {}; const n = W.N.find(n => n.sp === 'air'); W.N.forEach(m => { if (m.own === 1) m.own = 0; }); n.own = 1; n.t = 30; return { i: n.i, c }; });
    await p.waitForTimeout(500); await drag(await at(a.i), await at(0)); await p.waitForTimeout(500); await p.screenshot({ path: `shots/card-air-${w}.png` }); ok('空港(' + a.c + ')', await p.evaluate(() => WARDBG.W.G.some(g => g.fly && g.path[1] === 0)));
    console.log(eng, w + 'x' + h, log.join(' '), 'エラー', errs.join('|') || 'なし'); await b.close();
  }
})();
