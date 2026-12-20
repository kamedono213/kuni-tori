// WebKit(iPhone)と Chromium で、指で タップして 1回 バトルまで 通す。ボタンに ほかの 物が かぶっていないかも 見る。
// クラウド保存も 本物の DB で ためす(テスト ID は 最後に 消す)。実行: node tools/taptest.js [URL]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const URL = process.argv[2] || 'http://localhost:5431/';
(async () => {
  for (const [eng, w, h] of [['webkit', 375, 553], ['webkit', 667, 330], ['chromium', 412, 760]]) {
    const b = await pw[eng].launch(), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: eng === 'chromium' });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.__noLesson = true; }); await p.goto(URL); await p.waitForTimeout(800);
    const log = []; const ok = (n, v) => log.push(`${n}:${v ? 'OK' : 'NG'}`);
    const cover = async () => p.evaluate(() => [...document.querySelectorAll('button')].filter(el => { const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right > innerWidth) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y > innerHeight) return false; const t = document.elementFromPoint(x, y); return t && !el.contains(t) && !el.closest('.lscroll,.units'); }).map(el => el.id || el.textContent.trim().slice(0, 6)));
    const tap = async sel => { await p.tap(sel); await p.waitForTimeout(350); };
    let bad = [];
    bad.push(...await cover()); await tap('#new'); bad.push(...await cover());
    await tap('[data-col=green]'); await tap('[data-diff="0"]'); ok('色・むずかしさ', await p.isVisible('.opt.on[data-col=green]'));
    await tap('#go'); await p.waitForTimeout(1500); bad.push(...await cover());
    // 日本を タップ(地図の 点を 画面の 座標に)
    await p.evaluate(() => {}); const pt = await p.evaluate(() => { const cv = document.querySelector('.mapcv'), r = cv.getBoundingClientRect(); return null; });
    await tap('#zi'); await tap('#zo');
    await p.evaluate(() => { const card = document.getElementById('card'); }); 
    // 地図タップの かわりに: 中心を タップして 何かの 国が えらばれるか
    await p.touchscreen.tap(w * 0.5, h * 0.45); await p.waitForTimeout(400);
    const picked = await p.isVisible('#startHere'); ok('地図タップで国', picked);
    if (picked) await tap('#startHere'); else { await p.evaluate(() => { S.g = newGame('jp', 'green', 0, 'normal'); save(); mapScreen(); }); await p.waitForTimeout(800); }
    await p.waitForTimeout(1200); bad.push(...await cover());
    await tap('#mine'); ok('自分の国ボタン', await p.isVisible('.mapcv'));
    await tap('#list'); ok('リスト', await p.isVisible('.lrow')); await tap('.lrow'); ok('カード', await p.isVisible('#atk'));
    await tap('#atk'); ok('じゅんび', await p.isVisible('#fight')); bad.push(...await cover());
    const c0 = await p.evaluate(() => G().army.inf); await tap('.buy[data-t=inf][data-n="1"]'); ok('買う', (await p.evaluate(() => G().army.inf)) === c0 + 1);
    await tap('.up[data-t=inf]'); ok('強化', await p.evaluate(() => G().lv.inf === 2));
    bad.push(...await cover()); const ck = await p.$('.ck[data-d="-1"]:not([disabled])'); if (ck) { const n0 = await p.evaluate(() => cardsNow().length); await ck.tap(); await p.waitForTimeout(300); ok('札を へらす', (await p.evaluate(() => cardsNow().length)) === n0 - 1); await tap('.ck[data-d="1"]:not([disabled])'); }
    await tap('#fight'); await p.waitForTimeout(1500); bad.push(...await cover());
    // タップ→タップで 送る
    const q = await p.evaluate(() => { const { W, P } = WARDBG, r = document.querySelector('.wcv').getBoundingClientRect(), s = W.N.find(n => n.own === 1), d = s.nb.find(k => W.N[k].own !== 1); return [s.i, d].map(i => [P()[i][0] + r.left, P()[i][1] + r.top]); });
    await p.touchscreen.tap(...q[0]); await p.waitForTimeout(200); await p.touchscreen.tap(...q[1]); await p.waitForTimeout(300); ok('タップで進軍', await p.evaluate(() => WARDBG.W.sent[1] > 0));
    if (await p.$('.wcard')) { await p.evaluate(() => { WARDBG.W.cd[1] = 0; }); await p.waitForTimeout(100); await tap('.wcard'); ok('札', await p.evaluate(() => !!document.querySelector('.wcard.on'))); await tap('.wcard'); }
    await tap('#quit'); ok('にげる?', await p.isVisible('#askN')); const t1 = await p.evaluate(() => WARDBG.W.T); await p.waitForTimeout(500); ok('とまる', t1 === await p.evaluate(() => WARDBG.W.T)); await tap('#askN');
    // うらに まわって もどっても つづく(そのあいだ 時間は すすまない)
    const hid = v => p.evaluate(v => Object.defineProperty(document, 'hidden', { value: v, configurable: true }), v), WT = () => p.evaluate(() => WARDBG.W.T);
    await hid(true); await p.waitForTimeout(150); const t2 = await WT(); await p.waitForTimeout(1500); const t3 = await WT(); await hid(false); await p.waitForTimeout(700); const t4 = await WT(); ok('うらで とまり もどると つづく(' + [t2, t3, t4].map(v => v.toFixed(1)).join('→') + ')', t3 === t2 && t4 > t3 && t4 < t3 + 1.2);
    await p.screenshot({ path: `shots/tap-battle-${w}.png` });
    await p.waitForSelector('#askY', { timeout: 110000 }); ok('けっか', true); await tap('#askY');
    await p.waitForTimeout(800); ok('地図にもどる', await p.isVisible('.mapcv') || await p.isVisible('#askY'));
    // もどる 確認(画面の 🏠 と スマホの 戻る)
    if (await p.isVisible('#askY')) await tap('#askY');
    await tap('#quit'); ok('🏠確認', await p.isVisible('#leave-confirm')); await tap('#leave-confirm [data-a=no]');
    await p.goBack().catch(() => {}); await p.waitForTimeout(400); ok('戻る確認', await p.isVisible('#leave-confirm'));
    console.log(eng, w + 'x' + h, log.join(' '), 'かぶり:', bad.length ? bad.join(',') : 'なし', 'エラー:', errs.length ? errs.join('|') : 'なし');
    await b.close();
  }
  // クラウド
  const b = await pw.chromium.launch(), p = await (await b.newContext()).newPage(); await p.goto(URL); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => { S.g = newGame('jp', 'red', 1, 'normal'); S.g.coins = 4321; S.id = 'kt-test-x'; S.cloudAt = 0; const s = await CLOUD.save(true); const d = await CLOUD.load('kt-test-x'); await fetch(`${FB.db}/kunitoriSaves/kt-test-x.json?auth=${await fbAuth()}`, { method: 'DELETE' }); const gone = await CLOUD.load('kt-test-x'); return { s, coins: d && d.g.coins, gone: gone === null }; });
  console.log('クラウド', JSON.stringify(r)); await b.close();
})();
