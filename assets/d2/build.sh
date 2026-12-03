#!/bin/sh
# 使い方：assets/d2/build.sh [--sketch] <図.d2> [出力.svg]
# D2 で図を SVG にする。共通の設定をつなげてから D2 に渡す。
#   ふつう    ：theme.d2。D2 が埋め込む英字だけのフォントを外し、Wiki と同じ日本語のフォントで描かせる
#   --sketch ：sketch.d2。手書き風の線と、手書き風の日本語フォント（Klee One）を使う
# 必要なもの：d2（brew install d2）、python3。--sketch はフォントも（assets/sketch/README.md）
set -eu
sketch=0
if [ "${1:-}" = "--sketch" ]; then sketch=1; shift; fi
src="$1"
out="${2:-${src%.d2}.svg}"
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
if [ "$sketch" = 1 ]; then
  f="${WIKI_FONT_DIR:-$HOME/.cache/wiki-fonts}"
  cat "$here/sketch.d2" "$src" > "$tmp/in.d2"
  d2 --font-regular "$f/KleeOne-Regular.ttf" --font-italic "$f/KleeOne-Regular.ttf" \
     --font-bold "$f/KleeOne-SemiBold.ttf" --font-semibold "$f/KleeOne-SemiBold.ttf" \
     "$tmp/in.d2" "$tmp/out.svg" >/dev/null
else
  cat "$here/theme.d2" "$src" > "$tmp/in.d2"
  d2 --layout=elk "$tmp/in.d2" "$tmp/out.svg" >/dev/null
fi
python3 - "$tmp/out.svg" "$out" "$sketch" <<'PY'
import re, sys
s = open(sys.argv[1], encoding="utf-8").read()
if sys.argv[3] == "0":
    s = re.sub(r"@font-face\{[^}]*\}", "", s)
    stack = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",Meiryo,system-ui,sans-serif'
    s = re.sub(r"font-family:d2-[A-Za-z0-9-]+", "font-family:" + stack, s)
# 外側の svg に大きさを付ける（無いとブラウザが 300px と見なし、拡大表示の大きさが決まらない）
s = re.sub(r'(<svg\b(?![^>]*\swidth=)[^>]*?)\sviewBox="(\S+ \S+ (\d+) (\d+))"', r'\1 width="\3" height="\4" viewBox="\2"', s, count=1)
open(sys.argv[2], "w", encoding="utf-8").write(s)
PY
rm -rf "$tmp"
