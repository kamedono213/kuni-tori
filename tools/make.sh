#!/bin/sh
# まとめて 作る: app.js → ふりがな → docs/
cd "$(dirname "$0")/.." && node tools/assemble.js && node --check app/app.js && node D:/onze.ltd/tools/furigana/make-furi.js . | tail -1 && node tools/build-pages.js
