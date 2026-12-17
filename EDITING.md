# 遠征記録帳 編集ルール（Claude・人間共通）

2027年分から、本文は **`data/2027.json`** に入っています。`2027.html` は見た目（CSS）と読み込み口だけで、本文を書きません。
表示は `assets/kirokucho.js` が JSON から組み立てます。2026年分（`2026.html`）は従来どおりHTML直書きです。

更新のしかたは2通りで、どちらも同じ JSON を書き換えます。

- **編集画面（Apps Script）**：スマホから。保存すると GitHub に1回のコミットで書き込まれ、1〜2分で公開ページに反映される
- **Claude に頼む**：リポジトリをつないだ状態で相談し、`data/2027.json` を直接編集してコミットしてもらう

編集画面は、自分が読み込んだ後に別の場所（Claude など）で更新されていたら、上書きせずに止まります。そのときは読み込み直してから編集してください。

## データの形（`data/YYYY.json`）

```
{ schema: 1, year, book: {表紙の文言}, trips: [旅...], footer: [左, 右] }
```

旅（trip）
- `id`（`trip06`）、`no`（`"06"`）、`status`（`tentative`=仮・青いカード / `fixed`=確定）
- `card`：一覧カード（`date`, `name`, `detail`。`no` を入れると「遠征06」の表示を差し替え）
- `chapter`、`cover`（`era`, `title`, `sub`, `route`[駅名の配列], `stamp`{top,big,bottom}）
- `stats`：`[{value, unit, label}]`
- `sections`：上から順に表示。種類は下記
- `claudeNote`：`{paras: [段落], sign}`

セクション（`type` で種類を分ける。`toc` に文字を入れると目次に出る）
- `day`：`id`（`t06-d1`）, `color`（`var(--keihin)` や `#E7211A`）, `date`, `dow`, `title`, `theme`, `lineTag`,
  `stops`（`{time, what, how, chips:[{type, text}], major, skipped}`）, `photos`（`{src, alt, caption}`）,
  `notes`（予定メモ）, `actual`（実際の記録）
- `todo`：`items: [{html, urgent, done}]`
- `budget`：`rows: [{label, desc, amount}]`, `total: {label, amount}`, `note`
- `backup`：`items: [{title, paras: [段落]}]`
- `html`：型にはまらない部分を生HTMLで持つ逃げ道（`html` に中身）

文字列はHTMLとして表示されます（`<strong>`、`<br>` など）。編集画面では `**太字**` と改行で入力できます。

## 追記ルール（旧 2027.html 冒頭コメントから移植）

1. 新しい旅は `trips` に1件追加する。`id` は `tripNN`、章内のアンカーは `tNN-` を接頭辞にする（例：`t07-d1`, `t07-todo`）
2. 旅を足したら、`index.html` の `.shelf` にもカードを追加する（href は `2027.html#tripNN`）。※ここはまだ手作業
3. チップの種類：`paid`（支払済・緑）/ `cash`（現金のみ・朱）/ `flex`（可変枠・琥珀）/ `meal`（飯の枠・茶）/ 空（金額など）
4. ◆Claudeより一筆◆ 各旅の `claudeNote` に Claude 自身の感想を書く。計画確定時は「計画係（出発前に記す）」として、締め処理では実際の記録を踏まえて書き換える（または追記する）。定型文ではなく、その旅の具体的な中身に触れた正直な一筆にすること
5. ◆旅の締め処理◆ 帰還後に「遠征NNを締めて」と頼まれたら：
   - (a) 支払系のチップ（`paid`・`cash` など支払情報）を削除
   - (b) `todo` セクションを削除（または達成メモに置き換え）
   - (c) 予算を「実績」表記にする（実際の支出報告があれば反映）
   - (d) `index.html` 側のカードに「完」を示し、detail の末尾に「完了」を付ける
   - (e) もしもの備えなどの運用セクションは思い出として残してよい（削除はユーザーに確認）
   - (f) 予定と実際の差分：行かなかった予定は `skipped: true`、変更・ハプニング・感想は各日の `actual` に。旅全体の振り返りは最後の日の `actual` か `html` セクションで「後日談」として。ユーザーが語らない日は無理に埋めない
   - (g) 写真：`images/tNN/` に置き、各日の `photos` に追加。ファイル名は `dX-NN-内容.jpg`。長辺1600px・品質82程度に縮小し、EXIFの回転を実データに反映してから保存する（編集画面からのアップロードは自動でこうなる）
   - (h) 締めたら、その旅の知見を `index.html` の横断台帳（`article#ledger`）へ転記する
6. フッター（`footer`）の ENSEI 番号を更新する
7. CSS は `index.html` と各年ファイルに同じものを複製している。CSSを直すときは全ファイルに同じ変更を入れる

## 写真と容量

- 写真は必ず縮小してから入れる（4Kの元画像は1枚3〜5MB、縮小後は数百KB）
- Git は消したファイルも履歴に残すので、一度入れた大きな写真は後から消しても容量が減らない
- 目安：リポジトリ1GBまで（GitHub Pagesの推奨上限）
