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

## ✅ あなたの作業（後回しにしたもの）

上から順にやれば運用開始できます。所要時間の目安つき。

### A. 公開前に必須
1. **seeds.json の内容を公式HPで確認（30分）** — 15制度の金額・条件は作成時点（2026年12月）の知識で書いています。
   各 `url` を開いて `facts` / `points` / `condition` が最新か確認・修正してください。特に
   **高等学校等就学支援金・高額療養費・育児休業給付** は制度改正が続いているので要注意。
   ※LLMは `facts` に無い数字を使えない仕組みなので、ここが正しければ動画の数字も正しくなります。
2. **GitHub リポジトリ作成と push（5分）** — 公開リポジトリなら Actions 無料・無制限（非公開でも月2,000分の無料枠で足ります。1本約5分）。
   ```bash
   gh repo create seikatsu-shorts --public --source=. --push
   ```

### B. 通知とAI台本（任意だが推奨）
3. **Discord Webhook 作成（3分）** — 自分専用サーバーのチャンネル → 設定 → 連携サービス → ウェブフック → URLをコピー。
4. **Gemini APIキー取得（3分・無料）** — https://aistudio.google.com/apikey
5. **（任意）OpenAI APIキー** — 予備系。無くてもテンプレ台本に自動フォールバックします。
6. **GitHub Secrets 登録** — リポジトリ → Settings → Secrets and variables → Actions に
   `DISCORD_WEBHOOK_URL` / `GEMINI_API_KEY` / `OPENAI_API_KEY`。
7. **手動実行で動作確認** — Actions → generate-short → Run workflow。Discordに動画が届けばOK。

### C. まとめページ（GitHub Pages）
8. Settings → Pages → Source を **GitHub Actions** に変更 → Actions → pages → Run workflow。
   公開URL（`https://<ユーザー名>.github.io/seikatsu-shorts/`）をプロフィールと固定コメントに貼る。

### D. アカウント・収益化
9. **YouTube / TikTok アカウント作成**、アイコン・ヘッダー（外注するなら ココナラ等）。
10. **投稿時の毎回チェック**（Discord通知にも表示されます）
    - 数字・条件を公式HPで確認 / **AI生成コンテンツのラベルをON** / 固定コメントにまとめページURL
11. **アフィリエイト（ASP登録・審査）** — 審査通過後、`data/affiliates.json` にカテゴリ別にリンクを追加すると
    まとめページに「PR」表記付きで自動表示されます。
    ```json
    { "*": [{ "label": "無料FP相談はこちら", "url": "https://..." }],
      "税金": [{ "label": "確定申告ソフト", "url": "https://..." }] }
    ```
12. **題材を増やす** — `data/seeds.json` に同じ形式で追記（`id, name, category, audience, hook, points×3, condition, facts, sourceName, url`）。
13. **（任意）事業者向けシリーズ** — Actions の Run workflow で `source=jgrants` を指定すると、
    Jグランツの補助金で台本を作ります（LLMキー必須。Jグランツは毎週月曜に自動更新）。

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
