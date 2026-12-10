// Discord Webhook（無料）に完成動画と投稿用テキストを送る。未設定ならスキップ。
import fs from 'node:fs';

const LIMIT = 9.5 * 1024 * 1024; // 無料サーバーの添付上限10MB

export async function notifyDiscord({ videoPath, meta, runUrl }) {
  const hook = process.env.DISCORD_WEBHOOK_URL;
  if (!hook) {
    console.log('DISCORD_WEBHOOK_URL 未設定のため通知スキップ');
    return false;
  }
  const lines = [
    `🎬 **新しいショート動画ができました**（${meta.topic} / 台本: ${meta.provider}${meta.voiced ? '' : ' / ⚠無音'}）`,
    '',
    '**タイトル**',
    '```' + meta.title + ' #Shorts```',
    '**説明欄**',
    '```' + meta.description + '\n\n' + meta.hashtags.join(' ') + '```',
    '✅ 投稿前チェック: ①数字・条件を公式HPで確認 ②AI生成ラベルON ③固定コメントにまとめページURL',
    `公式: <${meta.url}>`,
  ];
  const size = fs.existsSync(videoPath) ? fs.statSync(videoPath).size : Infinity;
  if (size > LIMIT || !fs.existsSync(videoPath)) lines.push(`動画は添付上限超のためこちらから: ${runUrl || '(ローカル実行)'}`);
  const content = lines.join('\n').slice(0, 1990);

  const form = new FormData();
  form.append('payload_json', JSON.stringify({ content }));
  if (size <= LIMIT) form.append('files[0]', new Blob([fs.readFileSync(videoPath)], { type: 'video/mp4' }), 'short.mp4');
  const r = await fetch(hook, { method: 'POST', body: form });
  if (!r.ok) throw new Error(`Discord HTTP ${r.status}: ${await r.text()}`);
  console.log('Discordに通知しました');
  return true;
}
