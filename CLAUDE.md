# 生活防衛ショート

公的制度の情報から、ショート動画・画像・紙芝居・4コマ漫画を毎朝8時に作り、Discord に届ける。SNS への投稿は人が手で行う。

- 仕組み、コマンド、残っている作業: `README.md`
- このリポジトリは**公開**。個人の情報や非公開の予定を書かない。main に送ると、まとめページが公開される

## 変更の手順
1. 最初に `git pull --rebase`(Actions が `data/history.json` を毎日更新している)
2. `npm run generate:dry` で台本だけ確かめる(AI を1回使う)。**手元で生成すると `data/history.json` に「作成済み」と記録される**ので、確かめた後は `git checkout data/history.json` で戻す
3. 見た目を変えたら `npm run generate -- --topic=kougaku-ryouyou --no-notify` で作り、4形式とも目で見る(約2分)
4. `npm run typecheck`

## 注意
- **制度の数字と条件は、必ず公式ページで照合する。** 照合した日を `data/seeds.json` の `verified` に入れる。未照合(`null`)のものは自動生成されない
- 公式情報に無い数字を AI が書いたら捨てる仕組みがある。緩めない
- 音声は使わず、自作の BGM だけ(本人の選択)。画像生成 AI も使わない
- AI の呼び出しは1題材につき1回に抑える(無料枠のため)
- 自動投稿は作らない(規約と誤情報の対策として、投稿の前に人が確認する)
