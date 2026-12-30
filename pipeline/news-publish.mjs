// 足した題材をテストしてから main に反映する: npm run news:publish [-- --dry-run]
// 毎朝8時の自動実行と重ならない時間だけ動く。最新を取り込み、テストに通らなければ反映しない。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, today, p } from './lib.mjs';
import { WORK } from './news.mjs';

const dry = process.argv.includes('--dry-run');
const FILES = ['data/news.json', 'data/seeds.json', 'data/freelance.json'];
const run = (cmd, ...a) => execFileSync(cmd, a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/\n$/, '');
const stop = (m) => { console.error('反映しない: ' + m); process.exit(1); };

const jst = new Date(Date.now() + 9 * 3600e3);
const min = jst.getUTCHours() * 60 + jst.getUTCMinutes();
if (min >= 7 * 60 + 30 && min < 10 * 60) stop('7:30〜10:00 は毎朝の自動実行と重なるため。10時以降にもう一度');
if (run('git', 'branch', '--show-current') !== 'main') stop('main ブランチではない');
const changed = run('git', 'status', '--porcelain').split('\n').filter(Boolean).map((l) => l.slice(3));
const other = changed.filter((f) => !FILES.includes(f));
if (other.length) stop(`題材のほかにも変更がある: ${other.join(', ')}`);
if (!changed.length) { console.log('変更なし。反映するものはない'); process.exit(0); }
run('git', 'fetch', 'origin', 'main');
if (run('git', 'log', 'origin/main..HEAD', '--oneline')) stop('まだ公開していない別のコミットがある');
try {
  run('git', 'pull', '--rebase', '--autostash', 'origin', 'main');
} catch (e) {
  stop('最新の取り込みに失敗した。' + (e.stderr || e.message).slice(0, 300));
}
if (run('git', 'diff', '--name-only', '--diff-filter=U')) stop('最新の変更とぶつかった。手で直す');
try {
  run('npm', 'test');
  run('npm', 'run', 'typecheck');
} catch (e) {
  // 選んだ題材は手元に控えを残し、元の状態に戻す
  for (const f of changed) { fs.mkdirSync(path.join(WORK, 'failed'), { recursive: true }); fs.copyFileSync(p(f), path.join(WORK, 'failed', path.basename(f))); }
  if (!dry) run('git', 'checkout', '--', ...changed);
  stop(`テストに通らなかった。${dry ? '' : '題材は元に戻した（控え: work/news/failed）'}\n` + (e.stdout || '').split('\n').filter((l) => /not ok|✖|Error/.test(l)).slice(0, 10).join('\n'));
}
console.log('テストに通った: ' + changed.join(', '));
if (dry) { console.log('--dry-run のため、コミットも反映もしない'); process.exit(0); }
run('git', 'add', ...FILES);
run('git', 'commit', '-m', `選んだ新着の題材を追加（${today()}）\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`);
run('git', 'push', 'origin', 'HEAD:main');
run('git', 'fetch', 'origin', 'main');
if (run('git', 'rev-parse', 'HEAD') !== run('git', 'rev-parse', 'origin/main')) stop('送ったあとの番号が合わない');
console.log('反映した: ' + run('git', 'rev-parse', '--short', 'HEAD'));
