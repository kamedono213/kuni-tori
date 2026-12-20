// ---------- いつも 全画面(Android の Chrome)。さいしょの タップで 入り、ぬけたら 次の タップで 入りなおす。
// iPhone の Safari は ページの 全画面が できない(ホーム画面に 追加すれば 全画面)。むきは 固定しない(街とりは 縦でも 横でも あそべる)
(() => {
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (!rq || !matchMedia('(pointer: coarse)').matches) return;
  const app = matchMedia('(display-mode: fullscreen)'); let busy = false;
  const go = () => { if (busy || document.fullscreenElement || document.webkitFullscreenElement || app.matches) return; busy = true; try { Promise.resolve(rq.call(el, { navigationUI: 'hide' })).catch(() => {}).then(() => { busy = false; }); } catch (e) { busy = false; } };
  document.addEventListener('pointerup', go, true); document.addEventListener('click', go, true);
})();
// ---------- 起動
titleScreen();
updateAfter();
