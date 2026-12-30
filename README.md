# 生活防衛ショート動画 半自動生成（seikatsu-shorts）

公的制度データ → LLM台本 → Remotion（字幕＋オリジナルBGM）で、同じ題材から次の4形式を自動生成し、
Discord に「素材＋タイトル＋説明欄」を届けます。

| 形式 | サイズ | 枚数 | 向いている投稿先 |
|---|---|---|---|
| ショート動画 `short.mp4` | 1080×1920 / 25〜45秒 | 1本 | YouTubeショート・TikTok・リール |
| 画像 `images/` | 1080×1350 | 内容量に応じて1〜6枚（AIが判断。1枚で収まれば1枚） | Instagram・Threads・X のカルーセル |
| 紙芝居 `kamishibai/` | 1080×1350 | 6枚（ナレーション付き） | Instagram カルーセル・TikTokフォトモード |
| 4コマ漫画 `manga.jpg` | 1080×1920 | 1枚 | X・Threads・Instagram・ストーリーズ |

キャプションは動画用 `post.txt`、画像系用 `caption.txt`。
キャラクター（解説役「まもるん」・相談役「ハテナちゃん」）はこのリポジトリ用のオリジナルSVGで、
**画像生成AIを使わない**ので無料・回数制限なし・絵柄が毎回そろいます。
AI（Gemini）の呼び出しは**1題材につき1回**（4形式ぶんの原稿をまとめて生成）なので、無料枠（1日20回程度）でも余裕があります。**投稿だけは人がスマホから手動で行う**（スパム判定・規約対策）。

すべて無料枠で動きます（APIキーなしでもテンプレ台本＋無音で動作）。

```
data/seeds.json ─┐                      ┌→ out/<日付-id>/short.mp4 / post.txt / meta.json
data/jgrants.json┴→ 台本(Gemini→OpenAI→テンプレ) → 音声(BGM / VOICEVOX) → Remotion → Discord通知
                     └ 公式情報にない数字が出たら自動で破棄
```

## 構成

| パス | 役割 |
|---|---|
| `data/seeds.json` | 個人向け公的制度92件（公式ページと照合済み。公式URL・照合日・手書き台本） |
| `pipeline/collect.mjs` | Jグランツ公開API（無料・認証不要）から受付中の補助金を収集 → `data/jgrants.json` |
| `pipeline/llm.mjs` | 台本生成。Gemini → OpenAI → テンプレの順にフォールバック。数字の事実チェック付き |
| `pipeline/bgm.mjs` | BGMをAIが書いたコードで合成（96BPM・約20秒ループ。素材サイトの音源は不使用） |
| `pipeline/tts.mjs` | 声なし時は字幕を読み切れる尺を計算。`AUDIO_MODE=voice` 時は VOICEVOX で音声合成 |
| `pipeline/run.mjs` | 1本生成のオーケストレーター（題材ローテーション・履歴管理） |
| `pipeline/select.mjs` | 題材選び（両シリーズ共通。新着 → 固定の題材） |
| `data/news.json` / `data/sources.json` | 本人が選んだ新着の題材 / 見に行く公式サイトの一覧 |
| `pipeline/news*.mjs` | 新着の取得・検査・追加・反映（下の「新着の題材」） |
| `docs/news-task.md` | 週2回の予約タスクの指示書 |
| `pipeline/notify.mjs` | Discord Webhook に動画を添付して通知 |
| `pipeline/site.mjs` | GitHub Pages 用まとめページ（アフィリエイト枠付き）を生成 |
| `pipeline/formats.mjs` | 台本 → 画像/紙芝居/漫画の描画データ |
| `pipeline/render.mjs` | 1回のバンドルで動画と静止画をまとめて書き出し |
| `src/Short.tsx` / `Cards.tsx` / `Kamishibai.tsx` / `Manga.tsx` | 各形式のテンプレート |
| `src/Mascot.tsx` | オリジナルキャラ（表情5種: normal/happy/surprised/worried/thinking） |
| `.github/workflows/generate.yml` | 毎朝8時(JST)に生活防衛・フリーランスの各1本を生成 |
| `.github/workflows/pages.yml` | まとめページを GitHub Pages に公開 |

## ローカルで使う

```bash
npm install
npm run generate -- --topic=kougaku-ryouyou --no-notify   # 4形式まとめて生成（約2分）
npm run generate -- --only=cards,manga --no-notify        # 形式を絞る（video,cards,kamishibai,manga）
npm run studio                                            # ブラウザでテンプレートを編集・プレビュー
npm run generate:dry                                      # 台本と音声だけ（レンダリングなし）
npm run collect                                           # Jグランツの補助金を更新
npm run site                                              # まとめページを _site/ に生成
```

動画は既定で**声なし・オリジナルBGMのみ**（`AUDIO_MODE=bgm`）。読み上げに戻すときは `AUDIO_MODE=voice` にして VOICEVOX（`http://127.0.0.1:50021`）を起動。

---

## ✅ 進捗と、あなたの作業

### Claude が完了済み（2026-12-10）
- [x] seeds.json 15件を公式HPと照合（12件OK・修正反映済み。高額療養費の2026年8月「年間上限」新設、就学支援金の2026年度所得制限撤廃、URL移転3件など）
- [x] GitHub リポジトリ作成・push → https://github.com/moldiwaina/seikatsu-shorts （公開リポジトリ＝Actions無料）
- [x] GitHub Pages 公開 → https://moldiwaina.github.io/seikatsu-shorts/
- [x] Actions で VOICEVOX 音声付き生成を実行・成功（児童手当、28秒、2.3MB）。毎朝の自動実行も有効（2026-12-22に6時→8時へ変更）
- [x] 画像（複数枚）・紙芝居・4コマ漫画を追加。Actions で4形式の同時生成を確認（高額療養費、74秒）
- [x] 国税庁の3件（医療費控除・セルフメディケーション税制・雑損控除）を照合し、自動生成の対象に追加（2026-12-30）

### フリーランス向けシリーズ（自分用の通知）
毎朝8時、生活防衛シリーズとは別に「フリーランスのお金と仕事の知恵」を1本作り、**別の Discord チャンネル**に同じ形式（動画・画像・紙芝居・漫画）で届けます。
- 題材: `data/freelance.json`（100件 = 税金・制度・健康など76件 + 仕事の豆知識24件）。豆知識以外は公式ページと照合済み（`verified` が照合日）
- 選び方（`pipeline/select.mjs`）: まだ出していないもの → 時期が合うもの → 前回から日がたったもの。同じ分野は2日続けない。豆知識は4日に1回。90日以内に出したものは後回し
- 題材の印: `tip`＝豆知識（公式のURL・「知らなきゃ損」を出さない） / `plain`＝損得の話ではない（「知らなきゃ損」を出さない） / `months`＝時期の月（空ならいつでも） / `tone`＝注意書きの種類 / `refs`＝追加で照合した公式ページ
- 2周目からは、前回の見出しと要点（`data/history.json` に記録）を AI に渡し、違う切り口で書かせる
- 税制は毎年変わるので、年に1回（4月ごろ）と、期限のある題材の期限前に照合し直す
- テスト: `npm test`（AI も Discord も使わない）。90日分の試算は `node test/freelance.test.mjs --print 2027-01-10`
- 仕様と決定の履歴: `SPEC.md`
- 手動実行: Actions → generate-short → series に `freelance`（両方なら `both`）
- ローカル: `node pipeline/run.mjs --series=freelance`
- 通知先: Secrets の `DISCORD_WEBHOOK_URL_FREELANCE`（未設定なら通知だけスキップ）

### 新着の題材（両シリーズ）
週2回（月・木 19:00）、Mac の Claude アプリの予約タスクが公式の新着から候補を作り、会話の中で選んでもらいます。選んだものだけが翌朝以降に出ます。選ばなければ何も変わりません。予約タスクの名前は `seikatsu-news` です（状態は `docs/news-task.md`）。
```bash
npm run news:collect                       # 公式の見出しを集める（題材は変わらない）
npm run news:read -- <公式ページのURL>      # 決めた公式サイトのページを1つ読む
npm run news:add -- --check                # 候補（work/news/candidates.json）の検査だけ
npm run news:add -- --pick=<id>,<id>       # 選んだ候補だけを足す
npm run news:publish                       # テストして main に反映（7:30〜10:00 は動かない）
```
- 新着を1件取り消す: `data/news.json` からその項目を消して反映する。全部止める: 中身を `[]` にする（固定の題材で続く）
- 仕様と完成条件: `SPEC.md`

### あなたの作業（ここだけ残っています）
- [x] ~~Gemini APIキー・Discord Webhook の登録~~（2026-12-10 完了。Gemini台本＋Discord通知を Actions で確認済み）
  キーを変えるときは `.env` を書き換えて `npm run secrets`
4. **YouTube / TikTok / Instagram / X / Threads のアカウント作成**（使う所だけでOK）、アイコン・ヘッダー（外注するなら ココナラ等）。
   プロフィールに まとめページ https://moldiwaina.github.io/seikatsu-shorts/ を設定
5. **毎回の投稿**（Discord通知にもチェック項目が出ます）
   - 数字・条件を公式HPで確認 / **AI生成コンテンツのラベルをON** / 固定コメントにまとめページURL
   - 通知が無い間は Actions の実行ページ → Artifacts から一式（zip）を取得
   - 画像・紙芝居・漫画は投稿先が「AI生成」ラベルを求める場合のみON（絵はAI生成ではなくテンプレート描画、文章はAI生成）
6. **アフィリエイト（ASP登録・審査）** — 審査通過後、`data/affiliates.json` にリンクを追加（またはClaudeに依頼）。
   まとめページに「PR」表記付きで自動表示されます
   ```json
   { "*": [{ "label": "無料FP相談はこちら", "url": "https://..." }],
     "税金": [{ "label": "確定申告ソフト", "url": "https://..." }] }
   ```

### 任意
- 題材を増やす: `data/seeds.json` に同じ形式で追記（`verified` に照合日を入れたものだけ自動選択されます。文字数の上限は `test/news.test.mjs`）。Claudeに頼んでもOK
- 事業者向けシリーズ: Actions の Run workflow で `source=jgrants`（LLMキー必須。Jグランツは毎週月曜に自動更新）

### E. 運用・チューニング（4週目以降）
- 再生維持率を見て `pipeline/llm.mjs` の `buildPrompt`（フックの型）や `buildSegments`（つなぎの言葉）を調整。
- 見た目は `npm run studio` で `src/Short.tsx` を編集しながら確認。
- 声あり／BGMのみの切り替え: GitHub の Settings → Secrets and variables → Actions → Variables に `AUDIO_MODE` を `voice` で追加すると読み上げ付きに戻ります（未設定なら BGM のみ）。
- 声を変える（voice時）: `VOICEVOX_SPEAKER`（話者ID）。聞き比べは Actions の `voice-samples` を実行。クレジット表記は自動で切り替わります。
- BGM を差し替える: `public/bgm/bgm.wav` を好きな曲（利用規約を確認したもの）に置き換え、`.gitignore` の `public/bgm/` を外してコミット。

## 規約・注意

- **BGM**: `pipeline/bgm.mjs` がその場で合成するオリジナル曲なので、素材サイトの規約やクレジット表記は不要です。
- **VOICEVOX**（voice時のみ）: 商用利用可。動画内と説明欄に `VOICEVOX:キャラ名` のクレジットを自動で入れています。キャラごとの規約も確認してください。
- **Remotion**: 個人・従業員3名以下の企業は無料ライセンス（それ以上は有料）。
- **フォント**: Noto Sans JP（OFL、商用可）を Google Fonts から読み込み。
- 動画・説明欄・まとめページには「最新の申請要件は各自治体・省庁の公式HPをご確認ください」を必ず表示。
- 自動投稿APIは使っていません（アカウント凍結リスク回避のため）。
