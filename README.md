# 国とり せかいとういつ

世界地図の国を、その国の国旗の模様でぬった 国とりゲーム(家族用PWA)。2026-12-20 作成。
好きな国を1つ選び、となりの国(海の国からは船でほかの大陸)を自動バトルで取っていき、全197か国で世界統一。

- 公開: https://kamedono213.github.io/kuni-tori/
- 遊び方: 色(赤・青・緑)とむずかしさ(3段階)→ はじめる国をタップ → 黄色く光る国をせめる → ぐんび(歩兵・戦車・大砲・ヘリを買う/強化)→ 自動バトル(横から見た戦場、15〜30秒)→ 勝つとその国が自分の国旗に(境界線が消えて1つの国)。たおした敵は捕虜として仲間に
- 大国(超大国=米中露、大国=24か国)は強い。スタートに選ぶと兵とコインが多い。敵の大国は自分の強さに合わせて強くなるが、勝つと捕虜・コインが多い。負けても敵は減ったまま(hurt)
- 1回クリアすると「大国が せめてくる」モードが出る(勝った後30%で、となりの大国が自分の国をせめてくる)
- 記録: ID でクラウド保存(Firebase RTDB kunitoriSaves/<ID>、ルールは DigimonCard/firebase.rules.json)+「🔄 こうしん」

## データ
- 地図: Natural Earth 1:50m(world-atlas countries-50m.json、パブリックドメイン。ChiriPuzzle/research/raw にある)→ `node tools/build-map.js` で src/mapdata.js(投影・となり・海に面する・船の道)
- 国旗: KokkiKentei/app/flags(Wikipedia 現行)のコピー。国名は KokkiKentei/data/countries-master.js
- 兵・戦車・大砲・ヘリ・船の絵: いらすとや(https://www.irasutoya.com/ 規約: 非商用は無料・加工OK)の「兵隊のイラスト」heitai.png・「戦車のイラスト」war_sensya_noman.png・「大砲のイラスト」war_taihou.png・「軍用ヘリコプターのイラスト」war_gunyou_helicopter.png・「戦艦・軍艦のイラスト」senkan.png(app/img)。自分の色・てきの色は迷彩の緑の部分の色を変えて作る(src/battle.js recolor)。12/20 かずきさん「ユニットは生成しないで」で自作の図形から差しかえ。ゲーム内はタイトルの「📷 絵と 地図」

## 作り方
- `src/` → `node tools/assemble.js` で `app/app.js`(もどる確認・ふりがな・効果音は onze.ltd/reference の共通部品)
- ふりがな: `node D:\onze.ltd\tools\furigana\make-furi.js .`
- 公開用: `node tools/build-pages.js` で `docs/`
- 確認: `node serve.js`(5431)→ `node tools/shots.js [webkit]`(横667×330・870×400、縦375×553・412×760)、`node tools/taptest.js`、バランスは `node tools/simtest.js`(通しプレイ。R=0/1 D=0〜2 ME=国コード V=1)

## 状態
- 2026-12-20 Ver1.0 公開。確認済み: 横667×330・870×400/縦375×553・412×760 ではみ出しなし、WebKit 375×553・667×330 と Chromium 412×760 で タップ通し(色→国→リスト→ぐんび→バトル→結果→🏠確認・戻る確認)、クラウド保存(本物DB・テストID削除)、古いSW入りブラウザで新版が届く(tools/swcheck.js)、大国が せめてくる/世界統一→モード解放
- 未確認: 実機(SE2・sense9)での手ざわり・地図の重さ、子どもが遊んだ反応。じっせき はまだ無い
- バランス(simtest): ふつう・弱い国から順なら負け2回ほどで統一。小さい国は後半「こうさん させられる」(バトルなしで取れる)
