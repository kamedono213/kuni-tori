// PWA用アイコン: クリーム色の地に 🌏 と 日本の 温泉の 丸。Playwright で 撮る
// 実行: node tools/make-icons.js
const { chromium } = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const out = path.join(__dirname, '../app/icons'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, size, pad] of [['icon-192.png', 192, 0.08], ['icon-512.png', 512, 0.08], ['maskable-512.png', 512, 0.2], ['apple-touch-icon.png', 180, 0.08]]) {
    await p.setViewportSize({ width: size, height: size });
    const u = size * (1 - pad * 2);
    await p.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0"><div style="width:${size}px;height:${size}px;background:radial-gradient(circle at 50% 35%,#ffe3df,#e0413a);display:grid;place-items:center">
      <div style="width:${u}px;height:${u}px;border-radius:50%;background:radial-gradient(circle at 50% 60%,#bfe8f5,#4aa3df);display:grid;place-items:center;box-shadow:inset 0 ${u * 0.04}px 0 #0002">
        <span style="font-size:${u * 0.62}px;line-height:1;font-family:'Segoe UI Emoji','Noto Color Emoji',sans-serif">🌏</span></div></div>`);
    await p.screenshot({ path: path.join(out, name), clip: { x: 0, y: 0, width: size, height: size } });
  }
  await b.close(); console.log('icons written');
})();
