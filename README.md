# 生活防衛ショート動画 半自動生成（seikatsu-shorts）

公的制度データ → LLM台本 → VOICEVOX音声 → Remotion で縦型ショート（1080×1920, 25〜45秒）を自動生成し、
Discord に「動画＋タイトル＋説明欄」を届けます。**投稿だけは人がスマホから手動で行う**（スパム判定・規約対策）。

すべて無料枠で動きます（APIキーなしでもテンプレ台本＋無音で動作）。

```
data/seeds.json ─┐                      ┌→ out/<日付-id>/short.mp4 / post.txt / meta.json
data/jgrants.json┴→ 台本(Gemini→OpenAI→テンプレ) → 音声(VOICEVOX) → Remotion → Discord通知
                     └ 公式情報にない数字が出たら自動で破棄
```

## 構成

| パス | 役割 |
|---|---|
| `data/seeds.json` | 個人向け公的制度15件（公式情報・公式URL・手書き台本） |
| `pipeline/collect.mjs` | Jグランツ公開API（無料・認証不要）から受付中の補助金を収集 → `data/jgrants.json` |
| `pipeline/llm.mjs` | 台本生成。Gemini → OpenAI → テンプレの順にフォールバック。数字の事実チェック付き |
| `pipeline/tts.mjs` | VOICEVOX ENGINE で区間ごとに音声合成（未起動なら無音で続行） |
| `pipeline/run.mjs` | 1本生成のオーケストレーター（題材ローテーション・履歴管理） |
| `pipeline/notify.mjs` | Discord Webhook に動画を添付して通知 |
| `pipeline/site.mjs` | GitHub Pages 用まとめページ（アフィリエイト枠付き）を生成 |
| `src/` | Remotion の動画テンプレート |
| `.github/workflows/generate.yml` | 毎朝6時(JST)に1本生成 |
| `.github/workflows/pages.yml` | まとめページを GitHub Pages に公開 |

## ローカルで使う

```bash
npm install
npm run generate -- --topic=kougaku-ryouyou --no-notify   # 1本生成（約2分）
npm run studio                                            # ブラウザでテンプレートを編集・プレビュー
npm run generate:dry                                      # 台本と音声だけ（レンダリングなし）
npm run collect                                           # Jグランツの補助金を更新
npm run site                                              # まとめページを _site/ に生成
```

音声付きにするにはローカルで VOICEVOX アプリ（またはENGINE）を起動しておくだけ（`http://127.0.0.1:50021`）。

---

## ✅ 進捗と、あなたの作業

### Claude が完了済み（2026-12-10）
- [x] seeds.json 15件を公式HPと照合（12件OK・修正反映済み。高額療養費の2026年8月「年間上限」新設、就学支援金の2026年度所得制限撤廃、URL移転3件など）
- [x] GitHub リポジトリ作成・push → https://github.com/moldiwaina/seikatsu-shorts （公開リポジトリ＝Actions無料）
- [x] GitHub Pages 公開 → https://moldiwaina.github.io/seikatsu-shorts/
- [x] Actions で VOICEVOX 音声付き生成を実行・成功（児童手当、28秒、2.3MB）。毎朝6時の自動実行も有効
- [ ] 国税庁の3件（医療費控除・セルフメディケーション税制・雑損控除）は国税庁HPが停止中（2026-12-09〜）で未照合。
      `"verified": null` のため自動生成の対象外。国税庁HP復旧後に Claude に「国税庁の3件を照合して」と頼めば完了します

### あなたの作業（ここだけ残っています）
1. **Gemini APIキー取得（3分・無料）** — https://aistudio.google.com/apikey
   （未設定でもテンプレ台本で毎日動きます。AI台本にすると毎回言い回しが変わり、再利用コンテンツ判定を避けやすくなります）
2. **Discord Webhook 作成（3分）** — 自分専用サーバーのチャンネル → 設定 → 連携サービス → ウェブフック → URLをコピー
3. **Secrets 登録** — ターミナルで以下を実行し、プロンプトに値を貼り付け（画面に表示されません）
   ```bash
   cd ~/develop/seikatsu-shorts
   gh secret set GEMINI_API_KEY
   gh secret set DISCORD_WEBHOOK_URL
   gh secret set OPENAI_API_KEY   # 任意（予備系）
   ```
   登録後 `gh workflow run generate-short` で、Discordに動画が届くか確認できます
4. **YouTube / TikTok アカウント作成**、アイコン・ヘッダー（外注するなら ココナラ等）。
   プロフィールに まとめページ https://moldiwaina.github.io/seikatsu-shorts/ を設定
5. **毎回の投稿**（Discord通知にもチェック項目が出ます）
   - 数字・条件を公式HPで確認 / **AI生成コンテンツのラベルをON** / 固定コメントにまとめページURL
   - 通知が無い間は Actions の実行ページ → Artifacts から mp4 と post.txt を取得
6. **アフィリエイト（ASP登録・審査）** — 審査通過後、`data/affiliates.json` にリンクを追加（またはClaudeに依頼）。
   まとめページに「PR」表記付きで自動表示されます
   ```json
   { "*": [{ "label": "無料FP相談はこちら", "url": "https://..." }],
     "税金": [{ "label": "確定申告ソフト", "url": "https://..." }] }
   ```

### 任意
- 題材を増やす: `data/seeds.json` に同じ形式で追記（`verified` に照合日を入れたものだけ自動選択されます）。Claudeに頼んでもOK
- 事業者向けシリーズ: Actions の Run workflow で `source=jgrants`（LLMキー必須。Jグランツは毎週月曜に自動更新）

### E. 運用・チューニング（4週目以降）
- 再生維持率を見て `pipeline/llm.mjs` の `buildPrompt`（フックの型）や `buildSegments`（つなぎの言葉）を調整。
- 見た目は `npm run studio` で `src/Short.tsx` を編集しながら確認。
- 声を変える: `.env` / Secrets で `VOICEVOX_SPEAKER`（話者ID）。クレジット表記は自動で切り替わります。

## 規約・注意

- **VOICEVOX**: 商用利用可。動画内と説明欄に `VOICEVOX:キャラ名` のクレジットを自動で入れています。キャラごとの規約も確認してください。
- **Remotion**: 個人・従業員3名以下の企業は無料ライセンス（それ以上は有料）。
- **フォント**: Noto Sans JP（OFL、商用可）を Google Fonts から読み込み。
- 動画・説明欄・まとめページには「最新の申請要件は各自治体・省庁の公式HPをご確認ください」を必ず表示。
- 自動投稿APIは使っていません（アカウント凍結リスク回避のため）。
