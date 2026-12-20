// ---------- ゲームの 決まり(画面を使わない。tools/simtest.js の 通しプレイでも 使う)
// 国の とくちょう(地形・石油)。地形の 国は 守りが 少し つよく、バトルの 背景が かわる。石油の 国は お金が 多い
var TERRAIN = {};
'ru ca fi no se is mn kz kg tj'.split(' ').forEach(c => { TERRAIN[c] = 'cold'; });
'sa eg ly dz ae qa om ye iq jo ne ml td mr sd er dj kw bh tn eh na bw tm uz af'.split(' ').forEach(c => { TERRAIN[c] = 'desert'; });
'np bt ch at bo pe ad li ls am ge et rw bi'.split(' ').forEach(c => { TERRAIN[c] = 'mount'; });
const OIL = new Set('sa ae kw qa om bh iq ir ly dz ng ao ve no ru kz bn az gq ga cg tm'.split(' '));
const TERR_NAME = { cold: '❄️ さむい', desert: '🏜️ さばく', mount: '⛰️ やま' };
const capNeed = c => BY[c].tier >= 3 ? 3 : BY[c].tier >= 2 ? 2 : 1; // 大国は 首都を おとすまで 何回か せめる
// 前の ほぞんに ない ものを 足す
function fixG(g) { g.deck = g.deck || []; g.st = g.st || {}; g.siege = g.siege || {}; g.cont = g.cont || {}; g.ach = g.ach || {}; UT.forEach(t => { g.army[t] = g.army[t] || 0; g.lv[t] = g.lv[t] || 1; }); return g; }
// 1ターン(1バトル)ごとの 収入: 国の 数と 大きさ・石油・大陸ボーナス
function income() {
  const g = G(); let n = 10;
  for (const c of CT) if (mine(c.c)) n += 2 + Math.round(c.rank * 8) + (OIL.has(c.c) ? 15 : 0);
  return n + 60 * Object.keys(g.cont || {}).length;
}
function newGame(me, color, diff, mode) {
  const t = BY[me].tier;
  const g = fixG({ me, color, diff, mode, own: {}, coins: DIFF[diff].coins, army: { inf: 8 }, lv: {}, hurt: {}, wins: 0, battles: 0, start: Date.now() });
  if (t === 2) { g.army.inf += 6; g.army.tank += 2; g.coins += 150; }
  if (t === 3) { g.army.inf += 12; g.army.tank += 4; g.army.art += 1; g.coins += 300; }
  return g;
}
// やとえるか(条件を みたした か、前から もっている)
function unlocked(t, g = G()) {
  const u = UNLOCK[t]; if (!u) return false;
  if ((g.army[t] || 0) > 0 || (g.lv[t] || 1) > 1) return true;
  const st = g.st || {};
  return u.n != null ? myCount() >= u.n : u.sea ? (st.sea || 0) >= u.sea : u.big ? (st.big || 0) >= u.big : Object.keys(g.cont || {}).length >= u.cont;
}
// つぎに やとえる ユニット(国の 数で)
function nextUnlock() { const g = G(), n = myCount(); const t = BUY.filter(t => UNLOCK[t].n != null && !unlocked(t)).sort((a, b) => UNLOCK[a].n - UNLOCK[b].n)[0]; return t ? { t, left: UNLOCK[t].n - n } : null; }
const myValue = () => armyValue(G().army, G().lv);
// せめる国の てき(もちぬしの 強さで 決まる)
function foeOf(c, attacker) {
  const g = G(), o = attacker || ownerOf(c);
  const p = enemyPower(c, o, DIFF[g.diff].enemy, myCount(), attacker ? 0 : g.hurt[c] || 0, g.peak || 0);
  const sg = attacker ? 0 : (g.siege || {})[c] || 0; if (sg) { p.V *= 1 - 0.15 * sg; p.Vb *= 1 - 0.15 * sg; } // 首都に せまるほど てきは へる
  return Object.assign(enemyArmy(p), p, { coast: !!BY[c].coast, owner: o, defMul: TERRAIN[c] ? 1.15 : 1, terrain: TERRAIN[c] || null, need: o === c && !attacker ? capNeed(c) : 1, siege: sg });
}
// 勝てそうか(ことばと 色)
function oddsOf(V, tier) {
  const r = myValue() / Math.max(1, V);
  return r >= 8 && tier < 2 ? { k: 0, t: 'こうさん させられる', c: '#2fae6a' } : r >= 1.6 ? { k: 1, t: 'かんたん', c: '#2fae6a' } : r >= 1.15 ? { k: 2, t: 'かてそう', c: '#5a9e2a' } : r >= 0.85 ? { k: 3, t: 'ごかく', c: '#d08a12' } : { k: 4, t: 'きびしい', c: '#e04848' };
}
function buy(t, n) { if (!unlocked(t)) return false; const g = G(), c = UNITS[t].cost * n; if (g.coins < c) return false; g.coins -= c; g.army[t] = (g.army[t] || 0) + n; save(); return true; }
function upgrade(t) { const g = G(), c = upCost(t, g.lv[t]); if (g.lv[t] >= 10 || g.coins < c) return false; g.coins -= c; g.lv[t]++; save(); return true; }
// バトルの あと。res = { win, deadL, deadR } / surrender: こうさん
function applyResult(c, foe, res, defend) {
  const g = fixG(G()), out = { win: res.win, lost: {}, cap: {}, coins: 0, c, owner: foe.owner, join: [], cont: [] }, lock0 = BUY.filter(t => !unlocked(t));
  g.battles++; if (!defend && g.storm) g.storm--;
  // 生きのこった 兵は みんな もどる。たおれた 兵も 半分は けがが なおって もどってくる
  for (const t of UT) { const l = Math.ceil((res.deadL[t] || 0) * 0.5); if (l) { out.lost[t] = Math.min(l, g.army[t]); g.army[t] -= out.lost[t]; } }
  if (res.win) {
    const big = (foe.tier >= 2 ? 1.6 : 1) * Math.min(1, (foe.Vb || foe.V) / Math.max(1, foe.V));
    const rate = t => UNITS[t].cls === 'light' ? 0.35 : UNITS[t].cls === 'veh' ? 0.3 : 0.2;
    for (const t of UT) { const n = Math.floor((res.deadR[t] || 0) * rate(t) * big + (res.surrender ? (foe.army[t] || 0) * 0.2 : 0)); const to = foe.tier >= 2 && t === 'inf' ? 'elite' : t; if (n) { out.cap[to] = (out.cap[to] || 0) + n; g.army[to] += n; } } // 大国の 歩兵は エリート兵に
    out.coins = Math.round((foe.Vb || foe.V) * (res.surrender ? 0.35 : 0.55) * (foe.tier >= 2 ? 1.3 : 1) * (OIL.has(c) ? 1.5 : 1));
    g.coins += out.coins; g.wins++;
    if (!defend) {
      const need = foe.need || 1; g.siege[c] = (g.siege[c] || 0) + 1;
      if (foe.tier >= 2) g.st.big = (g.st.big || 0) + 1;
      if (res.sea) g.st.sea = (g.st.sea || 0) + 1;
      if (res.sp) g.st.sp = (g.st.sp || 0) + 1;
      if (res.surrender) g.st.sur = (g.st.sur || 0) + 1;
      if (g.siege[c] < need) out.siege = { done: g.siege[c], need };
      else {
        g.own[c] = g.me; delete g.hurt[c]; delete g.siege[c];
        // 大国の 首都を おとすと、まわりの 小さい国が「なかまに なりたい」と 言ってくる(3つまで)
        if (need > 1) for (const n of BY[c].nb.concat(BY[c].sea).map(k => CT[k]).filter(t => t.tier < 2 && !mine(t.c) && ownerOf(t.c) === t.c).sort((a, b) => (BY[c].nb.includes(b.k) - BY[c].nb.includes(a.k)) || a.rank - b.rank).slice(0, 3)) { g.own[n.c] = g.me; delete g.hurt[n.c]; out.join.push(n.c); g.st.join = (g.st.join || 0) + 1; }
        if (need > 1) g.st.cap = (g.st.cap || 0) + 1;
        // 大陸を ぜんぶ とった ボーナス
        contCheck(out);
      }
    }
  } else {
    out.coins = Math.round(foe.V * 0.1); g.coins += out.coins;
    if (defend) g.own[c] = foe.owner;
    else { let dv = 0, tv = 0; for (const t of UT) { dv += (res.deadR[t] || 0) * UNITS[t].cost; tv += (foe.army[t] || 0) * UNITS[t].cost; } g.hurt[c] = Math.min(0.6, (g.hurt[c] || 0) + 0.7 * dv / Math.max(1, tv)); }
  }
  if (defend && res.win) g.st.def = (g.st.def || 0) + 1;
  out.income = income(); g.coins += out.income;
  out.gwx = rollWeather();
  out.ach = checkAch();
  out.unl = lock0.filter(t => unlocked(t));
  if (armyCount(g.army) < 3) { g.army.inf += 3; out.help = 3; } // 兵が いなくなったら 3人 かけつける
  g.peak = myValue(); // 大国の 強さの もと(バトルの あとの 自分の 強さ。負けて へれば 大国も 少し よわく なる)
  save();
  return out;
}
function contCheck(out) {
  const g = G();
  for (const r of Object.keys(REG)) if (!g.cont[r] && CT.filter(t => t.reg === r).every(t => mine(t.c))) { g.cont[r] = true; out.cont.push(r); g.coins += 500; g.army.jet += 2; g.army.elite += 10; }
}
// イベント(勝ったあと ときどき): 🌊あらし / 🤝どうめい / 🎁たからばこ
function pickEvent(rnd = Math.random) {
  const g = G(); if (g.battles < 3 || rnd() > 0.25) return null;
  const at = attackable(), r = rnd();
  if (r < 0.4) {
    const cands = [...at.keys()].filter(c => BY[c].tier < 2 && ownerOf(c) === c && !g.siege[c]);
    if (cands.length) {
      const c = cands[Math.floor(rnd() * cands.length)], f = foeOf(c), cost = Math.max(20, Math.round((f.Vb || f.V) * 0.5 / 10) * 10);
      if (g.coins >= cost) return { k: 'ally', c, cost };
    }
  }
  if (r < 0.7 && !g.storm && [...at.values()].includes('sea') && [...at.values()].includes('land')) return { k: 'storm' };
  return { k: 'gift', coins: Math.max(50, Math.round(income() * 1.5 / 10) * 10) };
}
function applyEvent(ev, yes) {
  const g = G(), out = { cont: [] };
  if (ev.k === 'storm') g.storm = 1;
  if (ev.k === 'gift') g.coins += ev.coins;
  if (ev.k === 'ally' && yes && g.coins >= ev.cost) { g.coins -= ev.cost; g.own[ev.c] = g.me; delete g.hurt[ev.c]; g.st.join = (g.st.join || 0) + 1; g.st.ally = (g.st.ally || 0) + 1; contCheck(out); }
  out.ach = checkAch(); save();
  return out;
}
// 「大国だけ 攻めてくる」モード: 自分の 国の となりの 大国が せめてくる
function pickInvasion(rnd = Math.random) {
  const g = G(); if (g.mode !== 'invade' || rnd() > 0.3) return null;
  const cands = [];
  for (const c of CT) {
    if (!mine(c.c) || c.c === g.me) continue;
    for (const n of c.nb.concat(c.sea)) { const o = ownerOf(CT[n].c); if (o !== g.me && BY[o].tier >= 2 && ownerOf(o) === o) cands.push({ target: c.c, attacker: o }); }
  }
  return cands.length ? cands[Math.floor(rnd() * cands.length)] : null;
}
// ---------- じっせき(とると ごほうび が もらえる)。g.st は 数を かぞえる ところ
const ACH = [];
const A = (id, name, test, coins, units) => ACH.push({ id, name, test, coins, units: units || {} });
[5, 10, 25, 50, 100, 150].forEach((n, i) => A('own' + n, `国を ${n}こ とった`, g => myCount() >= n, [100, 200, 400, 800, 1500, 2500][i]));
A('ownall', '世界統一!', g => myCount() >= CT.length, 5000);
A('big1', 'はじめて 大国に 勝った', g => (g.st.big || 0) >= 1, 300, { elite: 5 });
A('super1', '超大国の 首都を おとした', g => CT.some(c => c.tier === 3 && c.c !== g.me && mine(c.c)), 1000, { jet: 3 });
A('cap3', '首都を 3つ おとした', g => (g.st.cap || 0) >= 3, 600);
A('cap10', '首都を 10 おとした', g => (g.st.cap || 0) >= 10, 2000, { heli: 5 });
A('sea1', '船で 海を わたった', g => (g.st.sea || 0) >= 1, 150, { tank: 2 });
A('sea10', '船で 10回 上陸した', g => (g.st.sea || 0) >= 10, 500);
A('cont1', 'はじめての 大陸せいは', g => Object.keys(g.cont).length >= 1, 500);
A('cont3', '3つの 大陸を せいは', g => Object.keys(g.cont).length >= 3, 1500);
A('sp1', 'ひっさつで 勝った', g => (g.st.sp || 0) >= 1, 150);
A('sp10', 'ひっさつで 10回 勝った', g => (g.st.sp || 0) >= 10, 800);
A('join5', 'なかまの 国が 5こ', g => (g.st.join || 0) >= 5, 400);
A('sur1', 'こうさん させた', g => (g.st.sur || 0) >= 1, 100);
A('elite20', 'エリート兵が 20人', g => (g.army.elite || 0) >= 20, 300);
A('lv5', '強化 Lv5', g => UT.some(t => g.lv[t] >= 5), 400);
A('lv10', '強化 Lv10(さいこう)', g => UT.some(t => g.lv[t] >= 10), 2000);
A('cold', 'さむい国を とった', g => CT.some(c => TERRAIN[c.c] === 'cold' && mine(c.c)), 200);
A('desert', 'さばくの国を とった', g => CT.some(c => TERRAIN[c.c] === 'desert' && mine(c.c)), 200);
A('mount', 'やまの国を とった', g => CT.some(c => TERRAIN[c.c] === 'mount' && mine(c.c)), 200);
A('oil5', '石油の国を 5こ', g => CT.filter(c => OIL.has(c.c) && mine(c.c)).length >= 5, 600);
A('b50', 'バトル 50回', g => g.battles >= 50, 500);
A('def1', 'せめてきた 大国から まもった', g => (g.st.def || 0) >= 1, 400);
A('keep', 'きろくを まもる(ID で ほぞん)', g => !!S.id, 200);
// まだ とっていない じっせきを しらべて、ごほうびを わたす。とった ものを かえす
function checkAch() {
  const g = G(); if (!g) return [];
  fixG(g); g.st = g.st || {};
  const got = [];
  for (const a of ACH) if (!g.ach[a.id] && a.test(g)) { g.ach[a.id] = Date.now(); g.coins += a.coins; for (const t in a.units) g.army[t] = (g.army[t] || 0) + a.units[t]; got.push(a); }
  if (got.length) save();
  return got;
}
const rewText = a => `🪙${a.coins}` + Object.entries(a.units).map(([t, n]) => `・${UNITS[t].name}${n}`).join('');

// ---------- 天気(本当の 気候と 今の 月で きまる)
// 気候は ケッペンの 気候区分(Köppen–Geiger。Beck ほか 2018 の 地図・Wikipedia「ケッペンの気候区分」)を 目安に、国ごとに 手で わけた。
// 季節は 本当の 今の 月。南半球(オーストラリア・南米の 南 など)は 月を 逆に して ある。
// m = その天気が おきる 月。eff = バトルへの えいきょう(both=両方 / home=その国の 兵は へいき)
const WX = {
  snow: { icon: '❄️', name: 'ふぶき', say: 'ふぶき: みんな 足が おそい(さむい国は へいき)' },
  sand: { icon: '🌪️', name: 'すなあらし', say: 'すなあらし: とおくまで うてない(さばくの国は へいき)' },
  rain: { icon: '🌧️', name: 'おおあめ(モンスーン)', say: 'おおあめ: 車が ぬかるみで おそい' },
  storm: { icon: '🌀', name: '台風', say: '台風: 船が 出せない' },
  heat: { icon: '🥵', name: 'もうしょ', say: 'もうしょ: ⚡が たまるのが おそい' },
  fog: { icon: '🌫️', name: 'きり', say: 'きり: 狙撃兵と 大砲が よわい' },
  squall: { icon: '⛈️', name: 'スコール', say: 'スコール: ヘリや ひこうきが 出せない' },
};
const CLIM = [
  // [天気, 国, 月]
  ['snow', 'ru ca fi se no is mn kz kg ee lv lt by us', [12, 1, 2, 3]],           // 北の 寒い 国の 冬
  ['snow', 'ar cl nz', [6, 7, 8]],                                                  // 南半球の 冬(パタゴニア・ニュージーランドの 山)
  ['sand', 'eg ly dz tn sa ae qa om ye iq kw bh jo sy ir', [3, 4, 5, 6, 7]],         // サハラ北・アラビアの 春〜夏(ハムシン・シャマール)
  ['sand', 'eh mr ml ne td sd bf', [11, 12, 1, 2, 3]],                               // サヘルの 冬(ハルマッタン)
  ['rain', 'in bd np bt pk mm th la kh vn lk', [6, 7, 8, 9]],                        // 南アジア・東南アジアの 夏の モンスーン
  ['rain', 'ng gh bj tg ci', [6, 7, 8, 9]],                                          // 西アフリカの モンスーン
  ['storm', 'jp kr kp tw ph cn vn', [7, 8, 9, 10], '台風'],                          // 東アジアの 台風
  ['storm', 'cu ht do jm bs mx us bz hn ni', [8, 9, 10], 'ハリケーン'],              // カリブ海・北米の ハリケーン
  ['storm', 'au mg mz', [1, 2, 3], 'サイクロン'],                                     // 南半球の サイクロン(夏)
  ['heat', 'es pt it gr tr fr', [7, 8]],                                              // 南ヨーロッパの 夏
  ['heat', 'in pk', [4, 5]],                                                          // インドの モンスーン前
  ['heat', 'au', [12, 1, 2]],                                                         // オーストラリアの 夏
  ['fog', 'gb ie nl be dk', [10, 11, 12, 1, 2]],                                      // イギリスなどの 秋冬の きり
  ['fog', 'pe cl', [6, 7, 8, 9]],                                                     // ペルー・チリの 海岸の きり(冬)
  ['squall', 'br co ve gy sr ec cd cg cm ga gq cf my id bn pg sg', null],             // 熱帯雨林(1年中)
];
const GWX = {
  nino: { icon: '🌊', name: 'エルニーニョ', say: 'エルニーニョが おきた!ペルーは 大雨、オーストラリアと インドネシアは もうしょ', set: { pe: 'squall', ec: 'squall', au: 'heat', id: 'heat', ph: 'heat' } },
  cold: { icon: '🥶', name: 'かんぱ', say: '寒波(かんぱ)が きた!北の 国は みんな ふぶき', m: [12, 1, 2], north: true },
};
const NORTH = new Set('ru ca us cn jp kr kp mn kz kg tj uz tm af ir tr ge am az ua by pl de fr gb ie es pt it at ch cz sk hu ro bg rs hr si ba me mk al gr md lt lv ee fi se no dk nl be lu is'.split(' '));
const COLD_HOME = new Set('ru ca fi se no is mn kz kg ee lv lt by'.split(' '));
const DESERT_HOME = new Set('eg ly dz tn sa ae qa om ye iq kw bh jo sy ir eh mr ml ne td sd bf'.split(' '));
const nowMonth = () => (typeof NOW_MONTH !== 'undefined' ? NOW_MONTH : new Date().getMonth() + 1);
// 1ターンごとに 天気を うごかす(つづく ターン数が へり、新しく おきる)。大きな 気候の 変化が おきたら その 情報を かえす
function rollWeather(rnd = Math.random) {
  const g = G(); if (!g) return null;
  g.wx = g.wx || {}; let news = null;
  for (const c in g.wx) { g.wx[c].t--; if (g.wx[c].t <= 0) delete g.wx[c]; }
  if (g.gwx) { g.gwx.t--; if (g.gwx.t <= 0) g.gwx = null; }
  const m = nowMonth();
  for (const [k, list, ms, nm] of CLIM) {
    if (ms && !ms.includes(m)) continue;
    for (const c of list.split(' ')) if (BY[c] && !g.wx[c] && rnd() < 0.12) g.wx[c] = { k, t: 2 + Math.floor(rnd() * 2), nm: nm || null };
  }
  if (!g.gwx && g.battles >= 4 && rnd() < 0.05) {
    const k = rnd() < 0.5 ? 'nino' : 'cold';
    if (k === 'nino' || GWX.cold.m.includes(m)) {
      g.gwx = { k, t: 3 };
      if (k === 'nino') for (const c in GWX.nino.set) g.wx[c] = { k: GWX.nino.set[c], t: 3, g: 'nino' };
      else for (const c of NORTH) if (BY[c]) g.wx[c] = { k: 'snow', t: 2, g: 'cold' };
      news = GWX[k];
    }
  }
  return news;
}
const wxOf = c => { const g = G(); return g && g.wx && g.wx[c] || null; };
const wxName = w => w.nm || WX[w.k].name;
const wxBlock = c => { const w = wxOf(c); return !!w && w.k === 'storm'; };
// バトルの 天気(せめる国の 天気)。home = 自分の はじめの 国
function wxBattle(c, home, rhome = c) {
  const w = wxOf(c); if (!w) return null;
  const d = WX[w.k], k = w.k;
  return {
    k, icon: d.icon, say: w.nm ? d.say.replace('台風', w.nm) : d.say,
    apply(B) {
      const [L, R] = B.SD;
      if (k === 'snow') { if (!COLD_HOME.has(home)) L.slow = 0.6; if (!COLD_HOME.has(rhome)) R.slow = 0.6; }
      if (k === 'sand') { if (!DESERT_HOME.has(home)) L.rng = 0.55; if (!DESERT_HOME.has(rhome)) R.rng = 0.55; }
      if (k === 'rain') L.vslow = R.vslow = 0.5;
      if (k === 'storm') B.coast = false;
      if (k === 'heat') L.wx = R.wx = 0.75;
      if (k === 'fog') L.fog = R.fog = true;
      if (k === 'squall') L.noAir = R.noAir = true;
    },
  };
}
