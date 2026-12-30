// Discord Webhook（無料）に 動画・画像・紙芝居・漫画 と投稿用テキストを送る。未設定ならスキップ。
import fs from 'node:fs';
import path from 'node:path';
import { SERIES_CONFIG, SERIES_ID } from './lib.mjs';

const LIMIT = 9.5 * 1024 * 1024; // 無料サーバーの添付上限 10MB/メッセージ を安全側で
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(hook, content, files = []) {
  const form = new FormData();
  form.append('payload_json', JSON.stringify({ content: content.slice(0, 1990) }));
  files.forEach((f, i) => form.append(`files[${i}]`, new Blob([fs.readFileSync(f)]), path.basename(path.dirname(f)) === 'images' || path.basename(path.dirname(f)) === 'kamishibai' ? `${path.basename(path.dirname(f))}-${path.basename(f)}` : path.basename(f)));
  for (let i = 0; i < 3; i++) {
    const r = await fetch(hook, { method: 'POST', body: form });
    if (r.ok) return;
    if (r.status === 429) { await sleep(((await r.json()).retry_after ?? 2) * 1000); continue; }
    throw new Error(`Discord HTTP ${r.status}: ${await r.text()}`);
  }
}

// 10枚・合計上限ごとに分割して送る
async function postFiles(hook, label, files) {
  let batch = [], size = 0, part = 1;
  const flush = async () => {
    if (!batch.length) return;
    await post(hook, `${label}${part > 1 ? `（続き${part}）` : ''}`, batch);
    batch = []; size = 0; part++;
    await sleep(800);
  };
  for (const f of files) {
    const s = fs.statSync(f).size;
    if (batch.length === 10 || size + s > LIMIT) await flush();
    batch.push(f); size += s;
  }
  await flush();
}

export async function notifyDiscord({ files, meta, runUrl }) {
  const env = SERIES_CONFIG[SERIES_ID].webhookEnv; // シリーズごとに別チャンネル
  const hook = process.env[env];
  if (!hook) {
    console.log(`${env} 未設定のため通知スキップ`);
    return false;
  }
  const head = [
    `🎬 ${meta.marks ? `【${meta.marks.join('・')}】` : ''}**${meta.topic}** の投稿セットができました（台本: ${meta.provider}${meta.audio === 'bgm' ? ' / BGMのみ' : meta.voiced ? '' : ' / ⚠無音'}）`,
    '**タイトル**',
    '```' + meta.title + ' #Shorts```',
    '**説明欄・キャプション**',
    '```' + meta.description + '\n\n' + meta.hashtags.join(' ') + '```',
    `✅ 投稿前チェック: ${meta.tip ? '①言い過ぎがないか確認（公的な情報ではない豆知識）' : '①数字・条件を公式HPで確認'} ②AI生成ラベルON ③固定コメント/プロフにまとめページURL`,
    ...(meta.tip ? [] : [`公式: <${meta.url}>`]),
    ...(meta.refs || []).map((u) => `公式: <${u}>`),
  ];
  const v = files.video && fs.existsSync(files.video) ? files.video : null;
  if (v && fs.statSync(v).size > LIMIT) head.push(`動画は添付上限超のためこちらから: ${runUrl || '(ローカル実行)'}`);
  await post(hook, head.join('\n'), v && fs.statSync(v).size <= LIMIT ? [v] : []);
  await sleep(800);
  // 自分用メモ: 公式情報から手で書いた損得（AIの台本とは別）
  if (meta.memo) {
    const m = meta.memo;
    await post(hook, ['🧾 **本当に得？ 自分用メモ**', `**✅ 実際に得すること**\n${m.merit}`, `**⚠️ デメリット・注意**\n${m.demerit}`, `**👤 向いている人**\n${m.fit}`, m.taxNote ? `※${m.taxNote}` : ''].filter(Boolean).join('\n\n'), []);
    await sleep(800);
  }
  if (files.cards.length) await postFiles(hook, `🖼 **画像投稿**（${files.cards.length}枚・Instagram/Threads/X向けカルーセル）`, files.cards);
  if (files.kamishibai.length) await postFiles(hook, `📜 **紙芝居**（${files.kamishibai.length}枚）`, files.kamishibai);
  if (files.manga.length) await postFiles(hook, '📖 **4コマ漫画**', files.manga);
  console.log('Discordに通知しました');
  return true;
}
