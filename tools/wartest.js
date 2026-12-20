// 街とりを 本物の 指の 動き(タッチを なぞる)で 1戦 とおす。街の 押しやすさ・はみ出しも 見る。先に node tools/build-pages.js と node tools/serve.js
// 実行: node tools/wartest.js [WebKit も: 1]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const URL = process.env.URL || 'http://localhost:5431/';
(async () => {
  const jobs = process.env.JOBS ? JSON.parse(process.env.JOBS) : [['chromium', 412, 760, 'gh', 1], ['chromium', 412, 760, 'cl', 0], ['chromium', 412, 760, 'jp', 0], ['chromium', 412, 760, 'id', 0], ['chromium', 412, 760, 'ru', 0], ['chromium', 412, 760, 'lu', 0], ['webkit', 375, 553, 'fr', 1], ['webkit', 375, 553, 'ru', 0], ['webkit', 667, 330, 'jp', 1], ['webkit', 667, 330, 'cl', 0], ['chromium', 870, 400, 'br', 0]];
  for (const [eng, w, h, c, full] of jobs) {
    const b = await pw[eng].launch(), cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: eng === 'chromium', deviceScaleFactor: 2 });
    const p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.__noLesson = true; }); await p.goto(URL); await p.waitForTimeout(700);
    const cdp = eng === 'chromium' ? await cx.newCDPSession(p) : null;
    const drag = async pts => {
      if (cdp) { const t = q => [{ x: q[0], y: q[1] }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t(pts[0]) }); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: t([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 6, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 6]) }); await p.waitForTimeout(12); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      else { await p.mouse.move(...pts[0]); await p.mouse.down(); for (let i = 1; i < pts.length; i++) await p.mouse.move(...pts[i], { steps: 6 }); await p.mouse.up(); }
    };
    await p.evaluate(c => { S.g = newGame(c === 'pt' ? 'es' : 'pt', 'red', 1, 'normal'); S.g.army = { inf: 30, tank: 2, art: 1, heli: 1 }; fixG(S.g); save(); fight(c, foeOf(c), false); }, c);
    await p.waitForTimeout(1300); await p.screenshot({ path: `shots/war-${c}-${w}-start.png` });
    const chk = await p.evaluate(() => { const r = document.querySelector('.wcv').getBoundingClientRect(), P = WARDBG.P(); let md = 1e9; P.forEach((a, i) => P.forEach((b, j) => { if (i < j) md = Math.min(md, Math.hypot(a[0] - b[0], a[1] - b[1])); })); const W = WARDBG.W, seen = new Set([0]), q = [0]; while (q.length) W.N[q.pop()].nb.forEach(k => { if (!seen.has(k)) { seen.add(k); q.push(k); } }); return { md: Math.round(md), n: P.length, conn: seen.size === P.length, out: P.filter(q => q[0] < 15 || q[1] < 20 || q[0] > r.width - 15 || q[1] > r.height - 25).length, over: document.documentElement.scrollHeight - innerHeight, ox: document.documentElement.scrollWidth - innerWidth, btn: [...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1; }).length }; });
    let acts = 0, res = '';
    for (let t = 0; t < (full ? 90 : 9); t++) {
      const st = await p.evaluate(() => { const { W, P } = WARDBG, r = document.querySelector('.wcv'); if (!r || W.over) return { over: true, win: W.win, why: W.why, T: W.T }; const b = r.getBoundingClientRect(); let got = null; const s = W.send; W.send = (a, d) => { got = { a, d }; return 0; }; W.aim(1); W.send = s; return { got: got && { a: got.a.slice(0, 3).map(i => [P()[i][0] + b.left, P()[i][1] + b.top]), d: [P()[got.d][0] + b.left, P()[got.d][1] + b.top] } }; });
      if (st.over) { res = `${st.win ? '勝ち' : 'まけ'}(${st.why} ${Math.round(st.T)}秒)`; break; }
      if (st.got) for (const a of st.got.a) { await drag([a, st.got.d]); acts++; }
      if (t === 4 && await p.isVisible('.wcard:not([disabled])') && await p.evaluate(() => { WARDBG.W.cd[1] = 0; return true; })) { await p.tap('.wcard'); await p.waitForTimeout(250); await p.screenshot({ path: `shots/war-${c}-${w}-card.png` }); }
      await p.waitForTimeout(t === 7 ? 250 : 1000); if (t === 7) await p.screenshot({ path: `shots/war-${c}-${w}-mid.png` });
    }
    if (full) { await p.waitForTimeout(500); await p.screenshot({ path: `shots/war-${c}-${w}-end.png` }); await p.waitForSelector('#askY', { timeout: 8000 }).catch(() => { res += ' けっか画面 NG'; }); await p.waitForTimeout(400); await p.screenshot({ path: `shots/war-${c}-${w}-result.png` }); }
    console.log(eng, w + 'x' + h, c, JSON.stringify(chk), 'なぞり', acts, res, 'エラー', errs.length ? errs.join('|') : 'なし'); await b.close();
  }
})();
