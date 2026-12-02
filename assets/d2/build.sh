#!/bin/sh
# 使い方：assets/d2/build.sh <図.d2> [出力.svg]
# D2 で図を SVG にする。共通の設定（theme.d2）をつなげ、
# D2 が埋め込む英字だけのフォントを外して、Wiki と同じ日本語のフォントで描かせる。
# 必要なもの：d2（brew install d2）、python3
set -eu
src="$1"
out="${2:-${src%.d2}.svg}"
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
cat "$here/theme.d2" "$src" > "$tmp/in.d2"
d2 --layout=elk "$tmp/in.d2" "$tmp/out.svg" >/dev/null
python3 - "$tmp/out.svg" "$out" <<'PY'
import re, sys
s = open(sys.argv[1], encoding="utf-8").read()
s = re.sub(r"@font-face\{[^}]*\}", "", s)
stack = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",Meiryo,system-ui,sans-serif'
s = re.sub(r"font-family:d2-[A-Za-z0-9-]+", "font-family:" + stack, s)
open(sys.argv[2], "w", encoding="utf-8").write(s)
PY
rm -rf "$tmp"
