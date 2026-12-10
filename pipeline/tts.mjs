// VOICEVOX ENGINE（ローカル/CIのDockerで無料実行）で区間ごとにwavを作る。
// エンジンに繋がらない場合は「無音＋文字数から推定した尺」で続行する（動画はテロップのみになる）。
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.VOICEVOX_URL || 'http://127.0.0.1:50021';
const SPEAKER = Number(process.env.VOICEVOX_SPEAKER || 3); // 3 = ずんだもん（ノーマル）
const SPEED = Number(process.env.VOICEVOX_SPEED || 1.2);
const CHARS_PER_SEC = 7.5; // 無音時の尺推定

// 話者IDからクレジット表記名を取得（「VOICEVOX:ずんだもん」形式が利用規約上必要）
export async function speakerCredit() {
  try {
    const r = await fetch(`${BASE}/speakers`, { signal: AbortSignal.timeout(5000) });
    for (const s of await r.json()) if (s.styles.some((st) => st.id === SPEAKER)) return `VOICEVOX:${s.name}`;
  } catch {}
  return SPEAKER === 3 ? 'VOICEVOX:ずんだもん' : 'VOICEVOX';
}

export async function engineAvailable() {
  try {
    const r = await fetch(`${BASE}/version`, { signal: AbortSignal.timeout(3000) });
    return r.ok;
  } catch {
    return false;
  }
}

// BGMのみ（声なし）のとき: 画面の文字を読み切れる尺にする
const READ_CHARS_PER_SEC = 7;
export function readingDuration(text) {
  const n = text.replace(/[【】\s]/g, '').length;
  return Math.max(3.2, 1.5 + n / READ_CHARS_PER_SEC);
}

// RIFF WAVヘッダから秒数を計算
function wavDuration(buf) {
  const byteRate = buf.readUInt32LE(28);
  let off = 12;
  while (off < buf.length - 8) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'data') return size / byteRate;
    off += 8 + size;
  }
  return (buf.length - 44) / byteRate;
}

async function synth(text) {
  const q = await fetch(`${BASE}/audio_query?${new URLSearchParams({ text, speaker: String(SPEAKER) })}`, { method: 'POST' });
  if (!q.ok) throw new Error(`audio_query HTTP ${q.status}`);
  const query = await q.json();
  query.speedScale = SPEED;
  query.prePhonemeLength = 0.05;
  query.postPhonemeLength = 0.15;
  const s = await fetch(`${BASE}/synthesis?speaker=${SPEAKER}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(query),
  });
  if (!s.ok) throw new Error(`synthesis HTTP ${s.status}`);
  return Buffer.from(await s.arrayBuffer());
}

/**
 * @param {{speech:string}[]} segments
 * @param {string} publicDir remotionのpublic/直下に置く相対ディレクトリ（例: audio/2026-12-10-xxx）
 */
export async function synthesizeAll(segments, publicDir, publicRoot) {
  const useEngine = await engineAvailable();
  if (!useEngine) console.warn(`⚠ VOICEVOX(${BASE})に接続できないため無音で生成します`);
  fs.mkdirSync(path.join(publicRoot, publicDir), { recursive: true });
  const out = [];
  for (const [i, seg] of segments.entries()) {
    if (!useEngine) {
      out.push({ ...seg, audio: null, durationSec: Math.max(1.5, seg.speech.length / CHARS_PER_SEC) });
      continue;
    }
    const wav = await synth(seg.speech);
    const rel = `${publicDir}/seg${i}.wav`;
    fs.writeFileSync(path.join(publicRoot, rel), wav);
    out.push({ ...seg, audio: rel, durationSec: wavDuration(wav) });
  }
  return { segments: out, voiced: useEngine };
}
