# Wiki

オーナー用の HTML の Wiki。素の HTML・CSS・JS で、サイトのビルドは無い。公開先：https://marmia.github.io/wiki/ （2026-12 時点）

## 役割

- **担当 BOT：** 自分の分野 `<分野>/` の中身、`toc.json`、`domains.json` の自分の分野の1件、公開前の確認、コミットと push
- **ナレ：** `index.html`、`assets/`、`_templates/`、この README

オーナーが「Wiki にして」と頼んだものだけを載せる。

## 構成

```
index.html                    Wiki の TOP（domains.json から描く）
domains.json                  分野の一覧
assets/                       共通の CSS と JS、図の道具
_templates/                   雛形
_samples/                     見本ページ
<分野>/index.html             分野の TOP（左に目次、右に説明と最近の更新）
<分野>/toc.json               分野の目次。書いた順に並ぶ
<分野>/<ページ>/index.html    ページ。図も同じフォルダーに置く
```

フォルダー名は英小文字とハイフン。パスは相対パスで書く。

## ページを作る

1. 作る形を決める。縦長の記事（読み込むもの）か、スライド（図を中心に見せるもの）。後からの変換はしない
2. 雛形を `<分野>/<ページ>/index.html` にコピーして、先頭のコメントに従って書く
3. `toc.json` に1件足す（`slug`、`title`、`summary`、`type`、`layout`、`updated`、`version`）。`updated` は `YYYY-MM-DD` で、分野の TOP の「最近の更新」（新しい順に5件）に使う。無いページはそこに出ない

| 型（`type`） | 使う場面 | 縦長の雛形 |
| --- | --- | --- |
| `explain` | 何かを理解する | `page-explain.html` |
| `howto` | 作り方、手順 | `page-howto.html` |
| `compare` | 案を比べて選ぶ | `page-compare.html` |
| `research` | 調べた結果の報告 | `page-research.html` |

スライドは、型を問わず `slides.html` を使う。`layout` は `scroll` か `slides`。

新しい分野は、`_templates/domain-index.html` を `<分野>/index.html` にコピーし、`toc.json`（`domain`、`title`、`groups`）を作って、`domains.json` に1件足す（`id`、`title`、`summary`、`bot`。フォルダー名が `id` と違うときだけ `path`）。

## 図

- 縦長の記事の流れ図：D2（`assets/d2/README.md`）
- スライドのグラレコ風の図：rough.js の部品（`assets/sketch/README.md`）

## 作業スペースで下書きする

レポートは、各 BOT の作業スペースの `report/<ページ>/index.html` に作る。作業スペースのルートで次を一度実行すると、雛形の相対パス（`../../assets/`）のまま CSS と JS が効く。

```sh
ln -s ~/Documents/wiki/assets assets
```

- ブラウザでファイルを直接開いて確認できる。分野の目次は出ず、パンくずの「Wiki」と「分野」のリンクは開けない（Wiki に置くと効く）
- グラレコ風の図を作る道具の準備（`npm install`）は、`~/Documents/wiki/assets/sketch` で一度だけ行う

## 確認する

リポジトリのルートで `python3 -m http.server 8765` を実行し、http://localhost:8765/ を開く。一覧と左の目次は `toc.json` などを読むので、ファイルを直接開くと出ない。

- CSS や JS を直した後は、強制再読み込み（⌘⇧R）をする
- スマホ幅は、Chrome の開発者ツール（⌘⌥I）の端末表示（⌘⇧M）で、幅 390 にして見る
- 縦長とスライドの両方、ライトとダークの両方で崩れないことを見る。スライドのはみ出しはコンソールに `[wiki]` の警告が出る

## 版とコミット

- 版を上げるときは、ページの `wiki:version` と `wiki:updated`、`toc.json`、ページの「変更の履歴」をそろえる
- コミットメッセージは `docs(<分野>): <題名> 第<版>版`。それ以外の変更は `接頭辞: 日本語の要約`

## 載せてはいけないもの（公開リポジトリのため）

- 個人情報、メールアドレス、トークン・パスワードなどの秘密
- 非公開の仕事や他人の情報
- 迷うものは、載せる前にオーナーに聞く
