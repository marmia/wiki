# グラレコ風の図の作り方

スライドの図は、`sketch.mjs` の部品（紙、人、ロボット、吹き出し、囲み、矢印、マーカー、時計、太陽、チェック）を座標で並べて作る。線は [Rough.js](https://roughjs.com) で手書き風にし、字は Klee One を使う。色はマーカー3色（`yellow`、`mint`、`coral`）と墨の線で、ダークは SVG の中で切り替わる。

## 準備（最初の1回）

```sh
cd ~/Documents/wiki/assets/sketch && npm ci   # roughjs と subset-font（版は package-lock.json で固定）。node_modules はコミットしない
mkdir -p ~/.cache/wiki-fonts && cd ~/.cache/wiki-fonts
base=https://raw.githubusercontent.com/google/fonts/main/ofl/kleeone
curl -sSfLO $base/KleeOne-Regular.ttf -O $base/KleeOne-SemiBold.ttf -O $base/OFL.txt   # 約18MB、SIL OFL
```

## 作る

Wiki のリポジトリのルートか、作業スペースのルート（`ln -s ~/Documents/wiki/assets assets` をした場所）で実行する。

1. ページのフォルダーに `figures.mjs` を書く（見本：`_samples/ai/sample-slides/figures.mjs`）
2. `node assets/sketch/build.mjs <ページのフォルダー>/figures.mjs`
3. `<名前>.svg`（PC 用の横長）と `<名前>-tall.svg`（スマホ用の縦長）ができる。ページでは `<picture>` で出し分ける

図で使う字だけを SVG に埋め込むので、1枚は 30〜100KB くらいになる（2026-12 時点の見本）。

## 大きさの目安

| 置き場所 | 横長の viewBox | 縦長の viewBox |
| --- | --- | --- |
| `s-figure` | 900 × 340 | 360 × 500 |
| `s-split` | 420 × 390 | 360 × 300 |
| `s-cover` | 360 × 400 | 360 × 270 |
| `s-summary` | 440 × 400 | 360 × 300 |

字は、横長で 26 以上、縦長で 20 以上にする。作ったら必ずブラウザで見て、字の重なりとはみ出しを確かめる。

## D2 の sketch モードとの使い分け

自動で配置する流れ図を手書き風にするだけなら `assets/d2/build.sh --sketch` でもよい。人や吹き出し、マーカーを自由に置くグラレコ風の図は、こちらを使う。
