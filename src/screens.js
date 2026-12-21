// ---------- 画面
const unitPics = {};
function unitPic(t, color) {
  const k = t + color; if (unitPics[k]) return unitPics[k];
  const st = t === 'elite' ? 'inf' : t, cv = SPR[st] && SPR[st][COLORS[color] ? color : 'enemy']; if (!cv) return '';
  return (unitPics[k] = cv.toDataURL());
}
const nameOf = c => esc(BY[c].n);
const tierTag = c => BY[c].tier >= 2 ? `<span class="tier t${BY[c].tier}">${TIER_NAME[BY[c].tier]}</span>` : '';

function titleScreen() {
  const g = S.g;
  show(`<div class="title">
    <div class="ttop"><span data-furi-slot></span><button class="btn sm" id="upd">🔄 こうしん</button></div>
    <div class="logo">${['jp', 'br', 'za', 'fr', 'au'].map(c => flagImg(c, 'lf')).join('')}</div>
    <h1>国とり せかいとういつ</h1>
    <p class="lead">国旗の 色で 世界を ぬりかえよう! <small class="ver" data-nofuri>Ver4.1</small></p>
    ${S.clears ? `<p class="prog">🏆 世界統一 ${S.clears}回</p>` : ''}
    <div class="tbtns">
      ${g ? `<button class="btn main big" id="cont">▶ つづきから <small>${flagImg(g.me, 'ifl')} ${nameOf(g.me)}・${myCount()}/${CT.length}か国</small></button>` : ''}
      <button class="btn ${g ? '' : 'main big'}" id="new">🌏 あたらしく はじめる</button>
      <div class="row2"><button class="btn" id="how">❓ あそびかた</button><button class="btn" id="cred">📷 絵と 地図</button><button class="btn" id="keep">${S.id ? '☁️ ID「<span data-nofuri>' + esc(S.id) + '</span>」で ほぞん中' : '💾 きろくを ネットにも ほぞん'}</button></div>
    </div></div>`, 'is-title');
  if (g) $('#cont').onclick = () => { SE.play('start'); mapScreen(); };
  $('#new').onclick = async () => { if (g && !await ask('<b>あたらしく はじめる?</b><p class="kn">いまの ゲームは 消えるよ</p>', 'はじめる')) return; SE.play('select'); setupScreen(); };
  $('#how').onclick = () => howTo();
  $('#keep').onclick = () => keepScreen();
  $('#cred').onclick = () => ask(`<b>絵と 地図の しゅってん</b><p class="kn" style="text-align:left">兵・車・ひこうき・船の 絵: いらすとや(https://www.irasutoya.com/)。「兵隊」「戦車」「大砲」「軍用ヘリコプター」「戦艦」「戦闘機」「ほふく前進する自衛官」「自衛隊員」「竜騎兵」「ケッテンクラート」「装甲車」「クーゲルパンツァー」「ミサイル」「パンジャンドラム」「地雷除去機」「救急車」「炊事トレーラー」「ドローン」「輸送ヘリコプター」「ステルス機」「潜水艦」「護衛艦」「空母」。色を 変えて つかっています。<br>地図: Natural Earth(国の形・街の場所)(パブリックドメイン)<br>国旗: Wikipedia の 国旗の 画像(国旗検定と おなじ)</p>`, 'OK', '');
  $('#upd').onclick = () => appUpdate();
}
function howTo() {
  ask(`<b>あそびかた</b><ol class="how">
    <li>さいしょに すきな 国を 1つ えらぶ。<b>大国</b>から はじめると 少し 有利。</li>
    <li><b>黄色く 光る 国</b>を せめられる。海の 国からは 🚢 船でも 行ける。</li>
    <li>バトルは「街とり」。<b>自分の 街から となりの 街へ ゆびで なぞる</b>と、兵の 半分が 進む。</li>
    <li>街の 数字より 多い 兵が 着くと、街が 自分の 国旗に かわる。🏰 <b>首都を とったら 勝ち!</b></li>
    <li>戦車や 大砲は「札」。4まい もっていける。バトルで 自分の 街に 出すと、たおされるまで のこって たたかう。</li>
    <li>戦車は 歩兵に、大砲は 戦車に、騎兵は 大砲と 白い 街に つよい。</li>
    <li>ぜんぶの 国を とったら 世界統一!</li>
    <li>📱 iPhoneは、共有ボタンの「ホーム画面に 追加」から ひらくと 画面いっぱいに なるよ。</li></ol>`, 'わかった', '');
}

function setupScreen() {
  const st = { color: 'red', diff: 1, mode: 'normal' };
  const draw = () => {
    show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← もどる</button><b>じゅんび</b></div>
      <div class="setup">
      <div class="sbox"><b>自分の 色</b><div class="opts">${Object.entries(COLORS).map(([k, c]) => `<button class="opt ${st.color === k ? 'on' : ''}" data-col="${k}"><img src="${unitPic('inf', k)}" alt=""><img src="${unitPic('tank', k)}" alt=""><span>${c.name}</span></button>`).join('')}</div></div>
      <div class="sbox"><b>むずかしさ</b><div class="opts">${DIFF.map((d, i) => `<button class="opt ${st.diff === i ? 'on' : ''}" data-diff="${i}"><span>${d.name}</span><small>${d.note}</small></button>`).join('')}</div></div>
      ${S.clears ? `<div class="sbox"><b>モード</b><div class="opts"><button class="opt ${st.mode === 'normal' ? 'on' : ''}" data-mode="normal"><span>ふつう</span><small>てきは せめてこない</small></button><button class="opt ${st.mode === 'invade' ? 'on' : ''}" data-mode="invade"><span>大国が せめてくる</span><small>となりの 大国が ときどき せめてくる</small></button></div></div>` : ''}
      <button class="btn main big" id="go">🌏 はじめる 国を えらぶ</button></div>`, 'is-page');
    $('#back').onclick = () => titleScreen();
    app().querySelectorAll('[data-col]').forEach(b => b.onclick = () => { st.color = b.dataset.col; SE.play('select'); draw(); });
    app().querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { st.diff = +b.dataset.diff; SE.play('select'); draw(); });
    app().querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { st.mode = b.dataset.mode; SE.play('select'); draw(); });
    $('#go').onclick = () => { SE.play('ok'); pickStart(st); };
  };
  SPRITES_READY.then(draw);
}

// はじめる 国を 地図で えらぶ
function pickStart(st) {
  show(`<div class="mapbox" id="mb"></div>
    <div class="hud top"><button id="back" class="btn sm" data-noconfirm>← もどる</button><b class="hmsg">はじめる 国を タップ</b></div>
    <div class="zoomb"><button class="btn zb" id="zi">＋</button><button class="btn zb" id="zo">－</button></div>
    <div class="card" id="card" hidden></div>`, 'is-map');
  let sel = null;
  const M = makeMap($('#mb'), { onTap: c => { sel = c; M.set('sel', c); SE.play('select'); card(); } });
  cleanup = () => M.stop();
  $('#back').onclick = () => setupScreen();
  $('#zi').onclick = () => M.zoom(1.5); $('#zo').onclick = () => M.zoom(1 / 1.5);
  function card() {
    const t = BY[sel], el = $('#card'); el.hidden = false;
    el.innerHTML = `${flagImg(sel, 'cfl')}<div class="cinfo"><b>${nameOf(sel)}</b> ${tierTag(sel)}<small>${REG[t.reg]}${t.tier >= 2 ? '・大国なので 少し 有利!' : ''}</small></div>
      <button class="btn main" id="startHere">この国で はじめる</button>`;
    $('#startHere').onclick = () => { S.g = newGame(sel, st.color, st.diff, st.mode); S.g.own = {}; save(); SE.play('perfect'); mapScreen(`${BY[sel].n} から スタート! 黄色く 光る 国を せめよう`, sel); };
  }
  loadFlags(CT.map(c => c.c)).then(() => M.redraw());
}

// メインの 地図
let lastFocus = null;
function mapScreen(note, focusC) {
  const g = fixG(G());
  if (myCount() >= CT.length) return clearScreen();
  if (!g.wx) { rollWeather(); save(); }
  const hi = attackable();
  show(`<div class="mapbox" id="mb"></div>
    <div class="hud top"><button id="quit" class="btn sm">🏠</button>
      <button class="stat sbtn" id="mine">${flagImg(g.me, 'ifl')}自分の国 <b>${myCount()}</b>/${CT.length}</button><span class="stat">🪙<b>${fmt(g.coins)}</b><small class="inc">+${fmt(income())}/ターン</small></span><span class="stat">⚔️<b>${fmt(armyCount(g.army))}</b></span>
      <button class="btn sm" id="achb">🏅 ${Object.keys(g.ach).length}/${ACH.length}</button><button class="btn sm" id="shop">🛒 ぐんび</button></div>
    <div class="zoomb"><button class="btn zb" id="zi">＋</button><button class="btn zb" id="zo">－</button><button class="btn zb" id="home">🎯</button></div>
    ${(() => { const nu = nextUnlock(); return nu ? `<div class="nextu"><img src="${unitPic(nu.t, 'enemy')}" alt="">あと ${nu.left}か国で ${UNITS[nu.t].name}が やとえる</div>` : ''; })()}
    <button class="btn listb" id="list">⚔️ せめられる国 ${hi.size}${g.storm ? " 🌊あらし" : ""}</button>
    <div class="card" id="card" hidden></div>
    ${note ? `<div class="note" id="note">${esc(note)}</div>` : ''}`, 'is-map');
  const M = makeMap($('#mb'), { hi, onTap: c => select(c), focus: focusC || lastFocus || g.me, zoom: 3 });
  cleanup = () => M.stop();
  $('#quit').onclick = () => titleScreen();
  $('#shop').onclick = () => { SE.play('select'); shopScreen(null); };
  $('#achb').onclick = () => { SE.play('select'); const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="mbox list"><div class="lhead"><b>🏅 じっせき ${Object.keys(g.ach).length}/${ACH.length}</b><button class="btn sm" id="ax" data-noconfirm>とじる</button></div><div class="lscroll">${ACH.map(a => `<div class="lrow ${g.ach[a.id] ? 'got' : ''}"><span class="ln">${g.ach[a.id] ? '🏅' : '⬜'} ${a.name}</span><small>${rewText(a)}</small></div>`).join('')}</div></div>`; document.body.appendChild(d); d.querySelector('#ax').onclick = () => d.remove(); };
  $('#zi').onclick = () => M.zoom(1.5); $('#zo').onclick = () => M.zoom(1 / 1.5);
  const goHome = () => { const own = CT.filter(c => mine(c.c)); const big = own.reduce((a, c) => c.area > a.area ? c : a, own[0]); M.focus(big.c, own.length > 25 ? 1.5 : own.length > 6 ? 2.2 : 3); SE.play('select'); };
  $('#home').onclick = goHome; $('#mine').onclick = goHome;
  $('#list').onclick = () => listModal(hi, c => { select(c); M.focus(c, 4); });
  const nt = $('#note'); if (nt) setTimeout(() => nt.remove(), 3500);
  if (focusC && mine(focusC) && focusC !== g.me) M.flashAt(focusC);
  function select(c) {
    lastFocus = c; M.set('sel', c); SE.play('select');
    const el = $('#card'); el.hidden = false; app().classList.add('has-card');
    const o = ownerOf(c), via = hi.get(c);
    if (mine(c)) { el.innerHTML = `${flagImg(g.me, 'cfl')}<div class="cinfo"><b>${nameOf(c)}</b><small>自分の 国だよ</small></div><button class="btn" id="cx">とじる</button>`; }
    else {
      const f = foeOf(c), od = oddsOf(f.V, f.tier);
      el.innerHTML = `${flagImg(o, 'cfl')}<div class="cinfo"><b>${nameOf(c)}</b> ${tierTag(o)}${o !== c ? `<small>いまは ${nameOf(o)}の 国</small>` : ''}
        <small>てき ${fmt(armyCount(f.army))}にん <span class="odds" style="background:${od.c}">${od.t}</span>${via === 'sea' ? ' 🚢 船で 行く' : ''}</small>${myCount() >= 5 ? `<small>${PERS[persOf(c)].icon} ${PERS[persOf(c)].name}</small>` : ''}<small>${traitTags(c, f)}</small></div>
        ${via ? `<button class="btn main" id="atk">⚔️ せめる</button>` : `<button class="btn" id="cx">まだ とおい</button>`}`;
      if (via) $('#atk').onclick = () => { SE.play('ok'); shopScreen(c); };
    }
    const cx = $('#cx'); if (cx) cx.onclick = () => { el.hidden = true; app().classList.remove('has-card'); M.set('sel', null); };
  }
  loadFlags(CT.map(c => c.c)).then(() => M.redraw());
}
function traitTags(c, f, noWx) {
  const a = [];
  const w = !noWx && wxOf(c); if (w) a.push(`${WX[w.k].icon} ${wxName(w)}`);
  if (TERRAIN[c]) a.push(TERR_NAME[TERRAIN[c]] + '(守り つよめ)');
  if (OIL.has(c)) a.push('🛢️ 石油');
  return a.join(' ');
}
function listModal(hi, onPick) {
  const rows = [...hi.keys()].map(c => { const f = foeOf(c); return { c, f, od: oddsOf(f.V, f.tier), via: hi.get(c) }; }).sort((a, b) => a.f.V - b.f.V);
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="mbox list"><div class="lhead"><b>せめられる国(よわい 順)</b><button class="btn sm" id="lx" data-noconfirm>とじる</button></div>
    <div class="lscroll">${rows.map(r => `<button class="lrow" data-c="${r.c}" data-noconfirm>${flagImg(ownerOf(r.c), 'lfl')}<span class="ln">${nameOf(r.c)} ${tierTag(ownerOf(r.c))}</span>${r.via === 'sea' ? '🚢' : ''}${wxOf(r.c) ? WX[wxOf(r.c).k].icon : ''}<span class="odds" style="background:${r.od.c}">${r.od.t}</span></button>`).join('')}</div></div>`;
  document.body.appendChild(d);
  d.querySelector('#lx').onclick = () => d.remove();
  d.querySelectorAll('.lrow').forEach(b => b.onclick = () => { d.remove(); onPick(b.dataset.c); });
}

// ぐんび(買う・強化する)。target が あれば その国との バトルの じゅんび
function shopScreen(target) {
  const g = G(), hi = target ? attackable() : null, via = target ? hi.get(target) : null;
  const f = target ? foeOf(target) : null;
  const draw = () => {
    const od = f ? oddsOf(f.V, f.tier) : null, hand = cardsNow(), pers = target && myCount() >= 5 && persOf(target), wx = target && wxOf(target), ng = t => wx && (WXFX[wx.k].no || []).includes(t);
    show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← 地図</button><b>${target ? 'バトルの じゅんび' : 'ぐんび'}</b><span class="stat">🪙<b>${fmt(g.coins)}</b></span></div>
      <div class="shop ${target ? 'two' : ''}">
      ${target ? `<div class="vs">
        <div class="vrow"><div class="vside">${flagImg(g.me, 'vfl')}<b>${nameOf(g.me)}</b><small>⚔️ ${fmt(armyCount(g.army))}にん</small></div><b class="vsx">VS</b>
          <div class="vside">${flagImg(ownerOf(target), 'vfl')}<b>${nameOf(target)}</b><small>⚔️ ${fmt(armyCount(f.army))}にん</small></div></div>
        <div class="foe">${(eu => eu.length ? `てきの 兵器 ${eu.map(t => `<span><img src="${unitPic(t, 'enemy')}" alt="">${UNITS[t].name}</span>`).join('')}` : 'てきは 歩兵だけ')(warSetup(target, f, false).eu)}</div>
        <p class="odd"><span class="odds big" style="background:${od.c}">${od.t}</span>${via === 'sea' ? ' 🚢 船で 上陸' : ''}<span class="eum">${warSetup(target, f, false).eu.map(t => `<img src="${unitPic(t, 'enemy')}" alt="てきの ${UNITS[t].name}">`).join('')}</span></p>${traitTags(target, f, true) ? `<p class="kn">${traitTags(target, f, true)}</p>` : ''}<p class="spots">街 ${CITY[target][3].length}${(myCount() < 2 ? [] : spotsOf(target)).map(([, k]) => ` ・ ${SPOT[k].icon} ${SPOT[k].name}`).join('')}</p>${pers ? `<p class="pers">${PERS[pers].icon} てきは ${PERS[pers].name}<small>${PERS[pers].tip}</small></p>` : ''}${f.tier >= 2 && ownerOf(target) === target ? '<p class="bossl">🏰🏰 首都が 2つ ある 大国戦!</p>' : ''}${wx ? `<p class="wxl">${WX[wx.k].icon} ${wxName(wx)}: ${WX[wx.k].say}</p>` : ''}${target && helpOf(target) ? '<p class="bossl hlp">💪 おうえんの 兵が きてくれた!</p>' : ''}<div class="hand">${[0, 1, 2, 3].map(i => { const t = hand[i]; return t ? `<button class="hs ${ng(t) ? 'ng' : ''}" data-i="${i}" data-noconfirm><img src="${unitPic(t, g.color)}" alt=""><b>${UNITS[t].name}</b>${ng(t) ? `<i>${WX[wx.k].icon}✕</i>` : ''}</button>` : '<span class="hs no">🎴</span>'; }).join('')}</div>
        <button class="btn main big" id="fight">⚔️ たたかう!</button>
        ${od.k === 0 ? '<button class="btn" id="sur">🏳️ こうさん させる(バトルなし)</button>' : ''}
      </div>` : ''}
      <div class="units"><p class="dkh">🎴 もっていく 札 <b>${hand.length}</b>/4まい <small>(つぎも 同じ 組)</small></p>${BUY.map(t => unitRow(t)).join('')}${UT.filter(t => !BUY.includes(t) && g.army[t]).map(t => unitRow(t)).join('')}</div>
      </div>`, 'is-page shopp');
    $('#back').onclick = () => mapScreen(null, target);
    app().querySelectorAll('.buy').forEach(b => b.onclick = () => { if (buy(b.dataset.t, +b.dataset.n)) { SE.play('ok'); draw(); } });
    app().querySelectorAll('.up').forEach(b => b.onclick = () => { if (upgrade(b.dataset.t)) { SE.play('star'); draw(); } });
    app().querySelectorAll('.ck').forEach(b => b.onclick = () => {
      const t = b.dataset.t; g.cards = cardsNow(); g.cardSet = true;
      if (b.dataset.d === '1') { if (g.cards.length >= 4) { toast('札は 4まいまで。いらない 札の －を おしてね'); return; } g.cards.push(t); } else { const i = g.cards.lastIndexOf(t); if (i >= 0) g.cards.splice(i, 1); }
      save(); SE.play('select'); draw();
    });
    app().querySelectorAll('.hs[data-i]').forEach(b => b.onclick = () => { g.cards = cardsNow(); g.cardSet = true; g.cards.splice(+b.dataset.i, 1); save(); SE.play('select'); draw(); });
    if (target) {
      $('#fight').onclick = () => fight(target, f, via === 'sea');
      const sr = $('#sur'); if (sr) sr.onclick = () => { const out = applyResult(target, f, { win: true, surrender: true, sea: via === 'sea', deadL: {}, deadR: {} }, false); resultModal(out, target, f); };
    }
  };
  SPRITES_READY.then(draw);
}

// ぐんびの 1行(やとえない ものは 🔒 と 条件)。札は もっていく まい数も えらぶ
function unitRow(t) {
  const g = G(), u = UNITS[t], lv = g.lv[t], uc = upCost(t, lv), can = BUY.includes(t), cd = CARDS.includes(t), ul = !can || unlocked(t);
  const pic = `<img class="upic" src="${unitPic(t, ul ? g.color : 'enemy')}" alt="">`;
  if (!ul) return `<div class="urow lock">${pic}<div class="uinfo"><b>🔒 ${u.name}</b><small>${unlockText(t)}と やとえる</small></div></div>`;
  const info = `<div class="uinfo"><b>${u.name} <span class="cnt">×${fmt(g.army[t])}</span>${can ? ` <span class="lv">Lv${lv}</span>` : ''}</b><small class="${cd ? 'cn' : ''}">${cd ? CARD[t].say + (CARD[t].vs ? '<br>' + CARD[t].vs : '') : can || t === 'elite' ? u.note : 'いまは 始めの 兵を 少し ふやす'}</small></div>`;
  if (!can) return `<div class="urow">${pic}${info}</div>`;
  const n = cd ? cardsNow().filter(x => x === t).length : 0;
  const ck = cd ? `<div class="cks"><button class="btn sm ck" data-t="${t}" data-d="-1" data-noconfirm ${n ? '' : 'disabled'}>－</button><b>🎴${n}</b><button class="btn sm ck" data-t="${t}" data-d="1" data-noconfirm ${n < (g.army[t] || 0) ? '' : 'disabled'}>＋</button></div>` : `<button class="btn sm buy" data-t="${t}" data-n="10" ${g.coins < u.cost * 10 ? 'disabled' : ''}>+10<small>🪙${u.cost * 10}</small></button>`;
  return `<div class="urow">${pic}${info}<div class="ubtn">${ck}<button class="btn sm buy" data-t="${t}" data-n="1" ${g.coins < u.cost ? 'disabled' : ''}>買う<small>🪙${u.cost}</small></button><button class="btn sm up" data-t="${t}" ${lv >= 10 || g.coins < uc ? 'disabled' : ''}>⬆️強化<small>${lv >= 10 ? 'MAX' : '🪙' + fmt(uc)}</small></button></div></div>`;
}
// はじめて 出会った ものを、1回の バトルに 1つだけ みじかく 教える
function lessonFor(st) {
  if (!S.seen) S.seen = {}; if (window.__noLesson) return null; // 検査の 時だけ
  const L = [], cs = cardsNow(); if (cs.some(k => UNIT[k])) L.push(['unit', '🎴 札は 兵器に なる', '札を えらんで 自分の 街を タップ。兵器は たおされるまで のこって、なぞると いっしょに 進むよ']);
  if (st.eu && st.eu.length) L.push(['eunit', '⚠️ てきも 兵器を 出す', '戦車には 大砲、大砲には 騎兵が つよいよ']);
  const sp = st.noSpot ? [] : spotsOf(st.c).map(s => s[1]);
  if (st.boss) L.push(['boss', '🏰 大国は 2だんがまえ', '首都を とっても、のこりの 兵が 2つ目の 首都へ うつるよ。2つとも とろう!']);
  if (sp.includes('fac')) L.push(['fac', '🏭 工場の 街', 'とると 兵が はやく ふえるよ']);
  if (sp.includes('air')) L.push(['air', '✈️ 空港の 街', 'とると どの 街へも とんで いけるよ。空港から なぞってみよう']);
  if (sp.includes('fort')) L.push(['fort', '🛡️ とりでの 街', 'つながっている てきの 街を うちつづけるよ']);
  if (st.wx) L.push(['wx-' + st.wx, `${WX[st.wx].icon} ${WX[st.wx].name}`, WX[st.wx].say + '。てきも 同じだよ']);
  if (st.pers) L.push(['pers-' + st.pers, `${PERS[st.pers].icon} ${PERS[st.pers].name} てき`, PERS[st.pers].tip]);
  return L.find(l => !S.seen[l[0]]) || null;
}
async function fight(target, f, sea) {
  const g = G(), ls = lessonFor(warSetup(target, f, false));
  if (ls) { S.seen[ls[0]] = 1; save(); await ask(`<b class="rh">${ls[1]}</b><p>${ls[2]}</p>`, 'わかった', ''); }
  battleScreen({ me: g.me, foe: ownerOf(target), setup: warSetup(target, f, false), cards: cardsNow(), army: g.army, en: f, terrain: f.terrain, myCol: g.color, done: res => {
    if (!res) { mapScreen('にげて きた', target); return; }
    res.sea = sea; res.sp = !!res.sp && res.win;
    const out = applyResult(target, f, res, false);
    resultModal(out, target, f);
  } });
}
function lostCap(o) { return UT.filter(t => o[t]).map(t => `${UNITS[t].name}${o[t]}`).join('・'); }
function resultModal(out, target, f, defend) {
  if (out.win) SE.play(defend ? 'clear' : 'perfect'); else SE.play('over');
  show('<div class="mapbox"></div>', 'is-map');
  const fullWin = out.win && !out.siege;
  const head = out.siege ? `🏰 ${BY[target].n}の 首都に せまった!(${out.siege.done}/${out.siege.need})` : defend ? (out.win ? `🛡️ ${BY[target].n}を まもった!` : `${BY[target].n}を とられた…`) : out.win ? `🎉 ${BY[target].n}を とった!` : `まけた… ${BY[target].n}は とれなかった`;
  const body = [
    out.win && lostCap(out.cap) ? `<p>🙋 ほりょが なかまに: <b>${lostCap(out.cap)}</b></p>` : '',
    out.siege ? `<p>あと ${out.siege.need - out.siege.done}回 勝つと 首都が おちる!</p>` : '',
    out.join.length ? `<p>🤝 ${out.join.map(c => BY[c].n).join('・')}が「なかまに なりたい!」と 言ってきた!</p>` : '',
    out.cont.map(r => `<p>🏆 ${REG[r]}を ぜんぶ とった! ボーナス 🪙500・ヘリ2・エリート兵10</p>`).join(''),
    out.coins ? `<p>🪙 コイン +${fmt(out.coins)}</p>` : '',
    out.gwx ? `<p class="achp">${out.gwx.icon} ${out.gwx.say}</p>` : '',
    out.income ? `<p>💰 今ターンの 収入 +${fmt(out.income)}</p>` : '',
    (out.unl || []).map(t => `<p class="achp">🔓 ${UNITS[t].name}が やとえるように なった!(ぐんびで 買えるよ)</p>`).join(''),
    (out.ach || []).map(a => `<p class="achp">🏅 じっせき「${a.name}」 ごほうび ${rewText(a)}</p>`).join(''),
    lostCap(out.lost) ? `<p class="kn">けがで ぬけた 兵: ${lostCap(out.lost)}</p>` : '',
    !out.win && !defend ? '<p class="kn">生きのこった 兵は みんな もどってきた。てきも へっているよ。もういちど!</p>' : '',
    out.win && f.tier >= 2 && !defend ? '<p>⭐ 大国に 勝った! ほりょは エリート兵に なったよ</p>' : '',
    out.help ? '<p class="kn">兵が いなくなったので 3にん かけつけて くれた</p>' : '',
  ].join('');
  ask(`<b class="rh">${head}</b>${body}`, out.win && !defend ? '地図へ' : 'OK', '').then(() => {
    if (myCount() >= CT.length) return clearScreen();
    const inv = !defend && out.win ? pickInvasion() : null;
    if (inv) return invasion(inv, target);
    const ev = !defend && out.win ? pickEvent() : null;
    if (ev) return eventModal(ev, target, out.income);
    mapScreen(out.income ? `💰 今ターンの 収入 +${fmt(out.income)}` : null, target);
  });
}
async function eventModal(ev, target, inc) {
  const g = G(); let yes = true, note = '';
  if (ev.k === 'ally') {
    SE.play('select');
    yes = await ask(`<b class="rh">🤝 なかまに なりたい!</b><p>${flagImg(ev.c, 'ifl')}</p><p>${BY[ev.c].n}が「🪙${fmt(ev.cost)} くれたら なかまに なるよ」と 言ってきた</p><p class="kn">いま 🪙${fmt(g.coins)} もっている</p>`, 'なかまに する', 'ことわる');
    note = yes ? `🤝 ${BY[ev.c].n}が なかまに なった!` : '';
  } else if (ev.k === 'storm') {
    SE.play('ng');
    await ask('<b class="rh">🌊 あらしが きた!</b><p>海が あれて、つぎの 1回は 船が 出せない</p><p class="kn">となりの 国(陸)は せめられるよ</p>', 'OK', '');
    note = '🌊 あらし: つぎの 1回は 船が 出せない';
  } else {
    SE.play('perfect');
    await ask(`<b class="rh">🎁 たからばこを 見つけた!</b><p>🪙 コイン +${fmt(ev.coins)}</p>`, 'やったー', '');
    note = `🎁 たからばこ 🪙+${fmt(ev.coins)}`;
  }
  const out = applyEvent(ev, yes);
  const extra = out.cont.map(r => `<p>🏆 ${REG[r]}を ぜんぶ とった! ボーナス 🪙500・ヘリ2・エリート兵10</p>`).join('') + (out.ach || []).map(a => `<p class="achp">🏅 じっせき「${a.name}」 ごほうび ${rewText(a)}</p>`).join('');
  if (extra) { SE.play('perfect'); await ask(`<b class="rh">🎉 やったね!</b>${extra}`, 'OK', ''); }
  if (myCount() >= CT.length) return clearScreen();
  mapScreen(note || (inc ? `💰 今ターンの 収入 +${fmt(inc)}` : null), ev.k === 'ally' && yes ? ev.c : target);
}
function invasion(inv, last) {
  const g = G(), f = foeOf(inv.target, inv.attacker);
  SE.play('ng');
  ask(`<b class="rh">⚠️ ${BY[inv.attacker].n}が せめてきた!</b><p>${flagImg(inv.attacker, 'ifl')} ねらわれたのは ${BY[inv.target].n}</p><p class="kn">てき ${fmt(armyCount(f.army))}にん</p>`, '🛡️ まもる', '').then(() => {
    battleScreen({ me: g.me, foe: inv.attacker, setup: warSetup(inv.target, f, true), cards: cardsNow(), army: g.army, en: f, terrain: f.terrain, myCol: g.color, done: res => {
      const r = res || { win: false, deadL: {}, deadR: {} };
      const out = applyResult(inv.target, f, r, true);
      resultModal(out, inv.target, f, true);
    } });
  });
}
function clearScreen() {
  const g = G();
  if (!g.cleared) { g.cleared = true; S.clears = (S.clears || 0) + 1; save(); }
  SE.play('perfect');
  show(`<div class="clear"><div class="cbig">${flagImg(g.me, 'clfl')}</div><h1>🌏 せかいとういつ!</h1>
    <p>${nameOf(g.me)}の 国旗で 世界が 1つに なった!</p><p class="kn">バトル ${g.battles}回・勝ち ${g.wins}回</p>
    <p>${S.clears === 1 ? '🆕 むずかしさを えらぶ 画面に「大国が せめてくる」モードが 出たよ!' : ''}</p>
    <button class="btn main big" id="again">もういちど あそぶ</button><button class="btn" id="tt">タイトルへ</button></div>`, 'is-page');
  $('#again').onclick = () => { S.g = null; save(); setupScreen(); };
  $('#tt').onclick = () => titleScreen();
}
