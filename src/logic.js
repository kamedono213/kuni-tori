// ---------- ゲームの 決まり(画面を使わない。tools/simtest.js の 通しプレイでも 使う)
function newGame(me, color, diff, mode) {
  const t = BY[me].tier;
  const g = { me, color, diff, mode, own: {}, coins: DIFF[diff].coins, army: { inf: 8, tank: 0, art: 0, heli: 0 }, lv: { inf: 1, tank: 1, art: 1, heli: 1 }, hurt: {}, wins: 0, battles: 0, start: Date.now() };
  if (t === 2) { g.army.inf += 6; g.army.tank += 2; g.coins += 150; }
  if (t === 3) { g.army.inf += 12; g.army.tank += 4; g.army.art += 1; g.coins += 300; }
  return g;
}
const myValue = () => armyValue(G().army, G().lv);
// せめる国の てき(もちぬしの 強さで 決まる)
function foeOf(c, attacker) {
  const g = G(), o = attacker || ownerOf(c);
  const p = enemyPower(c, o, DIFF[g.diff].enemy, myCount(), attacker ? 0 : g.hurt[c] || 0, g.peak || 0);
  return Object.assign(enemyArmy(p), p, { owner: o });
}
// 勝てそうか(ことばと 色)
function oddsOf(V, tier) {
  const r = myValue() / Math.max(1, V);
  return r >= 8 && tier < 2 ? { k: 0, t: 'こうさん させられる', c: '#2fae6a' } : r >= 1.6 ? { k: 1, t: 'かんたん', c: '#2fae6a' } : r >= 1.15 ? { k: 2, t: 'かてそう', c: '#5a9e2a' } : r >= 0.85 ? { k: 3, t: 'ごかく', c: '#d08a12' } : { k: 4, t: 'きびしい', c: '#e04848' };
}
function buy(t, n) { const g = G(), c = UNITS[t].cost * n; if (g.coins < c) return false; g.coins -= c; g.army[t] = (g.army[t] || 0) + n; save(); return true; }
function upgrade(t) { const g = G(), c = upCost(t, g.lv[t]); if (g.lv[t] >= 10 || g.coins < c) return false; g.coins -= c; g.lv[t]++; save(); return true; }
// バトルの あと。res = { win, deadL, deadR } / surrender: こうさん
function applyResult(c, foe, res, defend) {
  const g = G(), out = { win: res.win, lost: {}, cap: {}, coins: 0, c, owner: foe.owner };
  g.battles++;
  // けがした 兵の 半分は もどってくる
  for (const t of UT) { const l = Math.ceil((res.deadL[t] || 0) * 0.5); if (l) { out.lost[t] = Math.min(l, g.army[t]); g.army[t] -= out.lost[t]; } }
  if (res.win) {
    const big = (foe.tier >= 2 ? 1.6 : 1) * Math.min(1, (foe.Vb || foe.V) / Math.max(1, foe.V));
    const rate = { inf: 0.35, tank: 0.3, art: 0.25, heli: 0.2 };
    for (const t of UT) { const n = Math.floor((res.deadR[t] || 0) * rate[t] * big + (res.surrender ? foe.army[t] * 0.2 : 0)); if (n) { out.cap[t] = n; g.army[t] += n; } }
    out.coins = Math.round((foe.Vb || foe.V) * (res.surrender ? 0.35 : 0.55) * (foe.tier >= 2 ? 1.3 : 1)) + myCount();
    g.coins += out.coins; g.wins++;
    if (!defend) { g.own[c] = g.me; delete g.hurt[c]; }
  } else {
    out.coins = Math.round(foe.V * 0.1); g.coins += out.coins;
    if (defend) g.own[c] = foe.owner;
    else { let dv = 0, tv = 0; for (const t of UT) { dv += (res.deadR[t] || 0) * UNITS[t].cost; tv += (foe.army[t] || 0) * UNITS[t].cost; } g.hurt[c] = Math.min(0.6, (g.hurt[c] || 0) + 0.7 * dv / Math.max(1, tv)); }
  }
  if (g.army.inf + g.army.tank + g.army.art + g.army.heli < 3) { g.army.inf += 3; out.help = 3; } // 兵が いなくなったら 3人 かけつける
  g.peak = myValue(); // 大国の 強さの もと(バトルの あとの 自分の 強さ。負けて へれば 大国も 少し よわく なる)
  save();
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
