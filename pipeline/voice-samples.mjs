// 声の聞き比べ用：同じ台詞を複数の VOICEVOX 話者で読み上げて out/voice-samples/ に保存する。
// 使い方: node pipeline/voice-samples.mjs   （VOICEVOX ENGINE が起動している必要あり。CIでは voice-samples.yml）
import fs from 'node:fs';
import path from 'node:path';
import { p } from './lib.mjs';

const BASE = process.env.VOICEVOX_URL || 'http://127.0.0.1:50021';
const SPEED = Number(process.env.VOICEVOX_SPEED || 1.2);
const TEXT =
  '医療費が高くなっても、自己負担には上限があります。今日は高額療養費制度を3つのポイントで解説します。最新の情報は必ず公式サイトで確認してね。';

// [キャラ名, スタイル名] — 解説向きの落ち着いた声〜元気な声まで幅広く
const CANDIDATES = [
  ['ずんだもん', 'ノーマル'],
  ['四国めたん', 'ノーマル'],
  ['春日部つむぎ', 'ノーマル'],
  ['冥鳴ひまり', 'ノーマル'],
  ['WhiteCUL', 'ノーマル'],
  ['九州そら', 'ノーマル'],
  ['No.7', 'アナウンス'],
  ['小夜/SAYO', 'ノーマル'],
  ['青山龍星', 'ノーマル'],
  ['玄野武宏', 'ノーマル'],
  ['雀松朱司', 'ノーマル'],
  ['剣崎雌雄', 'ノーマル'],
];

const speakers = await (await fetch(`${BASE}/speakers`)).json();
const dir = p('out', 'voice-samples');
fs.mkdirSync(dir, { recursive: true });
const list = [];
let n = 0;
for (const [name, style] of CANDIDATES) {
  const sp = speakers.find((s) => s.name === name);
  const st = sp?.styles.find((x) => x.name === style);
  if (!st) {
    console.warn(`見つからない: ${name}/${style}`);
    continue;
  }
  const q = await (await fetch(`${BASE}/audio_query?${new URLSearchParams({ text: TEXT, speaker: String(st.id) })}`, { method: 'POST' })).json();
  q.speedScale = SPEED;
  const wav = Buffer.from(
    await (await fetch(`${BASE}/synthesis?speaker=${st.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q) })).arrayBuffer(),
  );
  const file = `${String(++n).padStart(2, '0')}_${name.replace(/[\/\s]/g, '_')}_${style}.wav`;
  fs.writeFileSync(path.join(dir, file), wav);
  list.push({ file, name, style, id: st.id });
  console.log(`✓ ${file} (id=${st.id})`);
}
fs.writeFileSync(path.join(dir, 'list.json'), JSON.stringify(list, null, 2));
fs.writeFileSync(path.join(dir, 'all-speakers.json'), JSON.stringify(speakers.map((s) => ({ name: s.name, styles: s.styles.map((x) => `${x.name}(${x.id})`) })), null, 1));
