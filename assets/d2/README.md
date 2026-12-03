# 図の作り方（D2）

縦長の記事の流れ図は [D2](https://d2lang.com) で書き、SVG にして、ページと同じフォルダーに置く。スライドのグラレコ風の図は `assets/sketch/` を使う。

1. `brew install d2`（v0.10.1 で確認、2026-12 時点）
2. 図を `<ページ>/flow.d2` に書く。向きは `direction: right`（横向き）
3. `assets/d2/build.sh <ページ>/flow.d2` で、同じ場所に `flow.svg` ができる
4. ページに `<figure id="..." class="figure"><img src="flow.svg" alt="..."><figcaption>図1 ...</figcaption></figure>` と書く
5. ブラウザで見て、文字の大きさ・余白・線の重なりを確かめる

- `theme.d2`：色（ライトとダーク）と文字の大きさ、箱の間隔。`assets/wiki.css` の色に合わせてある。`build.sh` が各図の前につなげる
- 箱は `{class: step}`、分かれ道は `{class: choice; shape: diamond}` を付ける
- `build.sh` は、D2 が埋め込む英字だけのフォントを外し、Wiki と同じ日本語のフォントで描かせる
- ダーク表示は SVG の中の `prefers-color-scheme` で切り替わる（`<img>` で読んでも効く）
- 図はタップかクリックで拡大できる（`wiki.js` が付ける。ページに書き足すものは無い）
- 箱は 6 つ前後までにする。多いと横に長くなり、ページの幅では文字が小さくなる

## 手書き風（sketch モード）

`assets/d2/build.sh --sketch <図>.d2` で、手書き風の線と Klee One の字になる（設定は `sketch.d2`、フォントの取得は `assets/sketch/README.md`）。Zen Kurenaido は箱の中の改行が崩れた（v0.10.1、2026-12 時点）。
