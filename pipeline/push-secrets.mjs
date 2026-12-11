// .env に書いたキーを GitHub Actions の Secrets に登録する（値は画面に表示しない）。
// 使い方: npm run secrets
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { p } from './lib.mjs';

const NAMES = ['GEMINI_API_KEY', 'DISCORD_WEBHOOK_URL', 'DISCORD_WEBHOOK_URL_FREELANCE', 'OPENAI_API_KEY'];
const file = p('.env');
if (!fs.existsSync(file)) {
  console.error('.env が見つかりません');
  process.exit(1);
}
const env = {};
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

let ok = 0;
for (const name of NAMES) {
  const v = env[name];
  if (!v) {
    console.log(`– ${name}: 空なのでスキップ`);
    continue;
  }
  if (name.startsWith('DISCORD_WEBHOOK_URL') && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(v)) {
    console.log(`✗ ${name}: Discord の Webhook URL の形ではありません（https://discord.com/api/webhooks/… ）`);
    continue;
  }
  // 値はコマンド引数ではなく標準入力で渡す（他のプロセスから見えないように）
  const r = spawnSync('gh', ['secret', 'set', name], { input: v, stdio: ['pipe', 'ignore', 'pipe'], cwd: p() });
  if (r.status === 0) {
    console.log(`✓ ${name}: 登録しました`);
    ok++;
  } else {
    console.log(`✗ ${name}: 登録に失敗 ${r.stderr.toString().trim()}`);
  }
}
console.log(ok ? '\n完了。次回の自動実行（毎朝6時）から使われます。' : '\n登録したキーはありません。.env を確認してください。');
