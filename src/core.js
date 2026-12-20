// ---------- 共通の部品: セーブ・画面・国のデータ
const SAVE_KEY = 'kunitori-v1';
// g: いまの ゲーム(null なら まだ はじめていない) / clears: 世界統一した回数 / ach: じっせき
// id・cloudAt: ID の クラウド保存(cloud.js)。t: さいごに 保存した 時刻
const S_DEF = { v: 1, t: 0, id: null, cloudAt: 0, g: null, clears: 0, ach: {}, stats: {} };
const fillSave = d => Object.assign(JSON.parse(JSON.stringify(S_DEF)), d && typeof d === 'object' ? d : {});
let S = (() => { let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; } return fillSave(d); })();
function save() { S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 保存できなくても あそべる */ } if (typeof CLOUD !== 'undefined') CLOUD.queue(); }
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* なくても あそべる */ }

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = () => document.getElementById('app');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let cleanup = null;
function show(html, cls = '') {
  if (cleanup) { try { cleanup(); } catch (e) { /* 次の 画面へ */ } cleanup = null; }
  const a = app(); a.className = cls; a.innerHTML = html; window.scrollTo(0, 0); return a;
}
function toast(t, ms = 2200) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d);
  setTimeout(() => d.remove(), ms);
}
function ask(html, yes, no = 'やめる') {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="mbox">${html}<div class="row2">${no ? `<button class="btn" id="askN" data-noconfirm>${no}</button>` : ''}<button class="btn main" id="askY" data-noconfirm>${yes}</button></div></div>`;
    document.body.appendChild(d);
    const n = d.querySelector('#askN'); if (n) n.onclick = () => { d.remove(); res(false); };
    d.querySelector('#askY').onclick = () => { d.remove(); res(true); };
  });
}
const fmt = n => Math.round(n).toLocaleString('ja-JP');

// ---------- 国
// COUNTRIES の 1行 → 使いやすい形に
const CT = COUNTRIES.map((r, k) => ({ k, c: r[0], n: r[1], reg: r[2], d: r[3], x: Math.min(r[4], MAP_W - 4), y: r[5], area: r[6], coast: !!r[7], nb: r[8], sea: r[9], tier: r[10], rank: r[11], bb: r[12] }));
const BY = {}; CT.forEach(c => { BY[c.c] = c; });
const REG = { asia: 'アジア', europe: 'ヨーロッパ', africa: 'アフリカ', namerica: '北アメリカ', samerica: '南アメリカ', oceania: 'オセアニア' };
const TIER_NAME = ['', '', '大国', '超大国'];
const flagUrl = c => `flags/${c}.svg`;
const flagImg = (c, cls = 'fl') => `<img class="${cls}" src="${flagUrl(c)}" alt="" draggable="false">`;

// 自分の色(ヘルメット・戦車)
const COLORS = {
  red: { name: '赤', main: '#e0413a', dark: '#9c2722', light: '#ff9b8f' },
  blue: { name: '青', main: '#2f6fe0', dark: '#1d4597', light: '#9cc0ff' },
  green: { name: '緑', main: '#2fa84f', dark: '#1d6e33', light: '#9be3ad' },
};
const ENEMY_COL = { main: '#8a8f7a', dark: '#5b5f4f', light: '#c9ccb8' };
const DIFF = [
  { name: 'やさしい', enemy: 0.65, coins: 320, note: 'てきが よわい。はじめての 人に' },
  { name: 'ふつう', enemy: 1.0, coins: 200, note: 'ちょうど いい つよさ' },
  { name: 'むずかしい', enemy: 1.4, coins: 120, note: 'てきが つよい。うでに じしんの ある 人に' },
];

// いまの ゲームの 国の もちぬし
const G = () => S.g;
const ownerOf = c => (G() && G().own[c]) || c;
const mine = c => !!G() && ownerOf(c) === G().me;
const myCount = () => CT.filter(c => mine(c.c)).length;
// せめられる国: 自分の国の となり(陸)か、海に面した 自分の国から 船で 行ける国
function attackable() {
  const out = new Map();
  for (const c of CT) {
    if (!mine(c.c)) continue;
    for (const n of c.nb) { const t = CT[n]; if (!mine(t.c)) out.set(t.c, 'land'); }
    if (!G().storm && !(typeof wxBlock === 'function' && wxBlock(c.c))) for (const n of c.sea) { const t = CT[n]; if (typeof wxBlock === 'function' && wxBlock(t.c)) continue; if (!mine(t.c) && !out.has(t.c)) out.set(t.c, 'sea'); }
  }
  return out;
}
