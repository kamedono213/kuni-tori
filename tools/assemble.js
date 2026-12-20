// app/app.js を作る: 「もどる」確認 + ふりがな + 効果音(onze.ltd/reference の共通部品)+ src の本体
// 実行: node tools/assemble.js
const fs = require('fs'), path = require('path');
const REF = 'D:/onze.ltd/reference';
const rd = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const src = ['mapdata.js', 'citydata.js', 'core.js', 'units.js', 'logic.js', 'citywar.js', 'battle.js', 'map.js', 'warscreen.js', 'screens.js', 'cloud.js', 'boot.js'].map(f => rd(path.join(__dirname, '../src', f))).join('\n');
const out = "'use strict';\n" + rd(REF + '/leave-confirm-snippet.js') + '\n' + rd(REF + '/furigana-runtime.js') + '\n' + rd(REF + '/se-snippet.js') + '\n' + src;
// 確認の ことばを やさしく(12/20 かずきさん「こわいアナウンス出るのやめて」)
const soft = out.replace('本当にもどりますか？', 'もどる?').replace('いまの続きは消えることがあります。', 'きろくは のこるよ');
if (soft === out) throw new Error('確認の ことばが 見つからない');
fs.writeFileSync(path.join(__dirname, '../app/app.js'), soft);
console.log('app.js', out.length);
