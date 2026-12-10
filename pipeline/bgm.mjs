// オリジナルBGMをコードで合成する（素材サイト不要・著作権は自分のもの）。
// 96BPM・C-G-Am-F の明るい8小節ループ（約20秒）。マリンバ風アルペジオ＋パッド＋ベース＋軽いドラム。
// 小節の尾は先頭に折り返して足すので、Remotion側で loop してもつなぎ目が出ない。
import fs from 'node:fs';
import path from 'node:path';

const SR = 44100;
const BPM = 96;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const BARS = 8;
const LEN = Math.round(BAR * BARS * SR);

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// [ベース, 和音] （ボイスリーディングを滑らかに）
const CHORDS = [
  [48, [60, 64, 67]], // C
  [43, [59, 62, 67]], // G
  [45, [60, 64, 69]], // Am
  [41, [60, 65, 69]], // F
];

export function synthBgm() {
  const buf = new Float32Array(LEN);
  const add = (t0, dur, fn) => {
    const s0 = Math.round(t0 * SR);
    const n = Math.round(dur * SR);
    for (let i = 0; i < n; i++) buf[(s0 + i) % LEN] += fn(i / SR);
  };
  let seed = 12345;
  const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;

  for (let bar = 0; bar < BARS; bar++) {
    const [bass, triad] = CHORDS[bar % 4];
    const t = bar * BAR;
    const second = bar >= 4;

    // パッド: 倍音を抑えた和音、ゆっくり立ち上がり
    for (const m of triad) {
      for (const det of [-0.004, 0.004]) {
        const f = hz(m) * (1 + det);
        add(t, BAR + 0.5, (x) => {
          const env = Math.min(1, x / 0.35) * (x > BAR ? Math.max(0, 1 - (x - BAR) / 0.5) : 1);
          let v = 0;
          for (let k = 1; k <= 5; k++) v += Math.sin(2 * Math.PI * f * k * x) / k ** 1.8;
          return v * env * 0.028;
        });
      }
    }

    // ベース: 1拍目・2拍裏・3拍目・4拍目
    for (const [b, d] of [[0, 1.2], [1.5, 0.45], [2, 0.9], [3, 0.9]]) {
      const f = hz(bass);
      add(t + b * BEAT, d * BEAT + 0.1, (x) => {
        const env = Math.min(1, x / 0.005) * Math.exp(-x * 2.5) * Math.min(1, (d * BEAT + 0.1 - x) / 0.05);
        return (Math.sin(2 * Math.PI * f * x) + 0.25 * Math.sin(4 * Math.PI * f * x)) * env * 0.2;
      });
    }

    // マリンバ風アルペジオ（後半4小節はパターンを変える）
    const tones = [...triad.map((m) => m + 12), triad[0] + 24];
    const pattern = second ? [3, 2, 1, 2, 0, 2, 1, 3] : [0, 1, 2, 1, 3, 2, 1, 2];
    pattern.forEach((idx, i) => {
      const f = hz(tones[idx]);
      const accent = i % 2 === 0 ? 1 : 0.7;
      add(t + (i * BEAT) / 2, 0.7, (x) => {
        const a = Math.min(1, x / 0.003);
        return a * accent * (Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 6) + 0.25 * Math.sin(2 * Math.PI * f * 4 * x) * Math.exp(-x * 30)) * 0.1;
      });
    });

    // ドラム
    for (let beat = 0; beat < 4; beat++) {
      const bt = t + beat * BEAT;
      if (beat % 2 === 0) {
        let ph = 0;
        add(bt, 0.35, (x) => {
          ph += (2 * Math.PI * (45 + 80 * Math.exp(-x * 30))) / SR;
          return Math.sin(ph) * Math.exp(-x * 9) * 0.32;
        });
      } else {
        let prev = 0;
        add(bt, 0.2, (x) => {
          const n = noise();
          const hp = n - prev;
          prev = n;
          return hp * Math.exp(-x * 22) * 0.05;
        });
      }
      for (const off of [0.5]) {
        let p1 = 0;
        add(bt + off * BEAT, 0.06, (x) => {
          const n = noise();
          const hp = n - p1;
          p1 = n;
          return hp * Math.exp(-x * 70) * 0.03;
        });
      }
    }
  }

  // 正規化（ピーク -3dB）
  let peak = 0;
  for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const g = 0.7 / peak;
  for (let i = 0; i < LEN; i++) buf[i] *= g;
  return buf;
}

export function writeWav(file, samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

// public/bgm/bgm.wav が無ければ作る。戻り値は public/ からの相対パス
export function ensureBgm(publicRoot) {
  const rel = 'bgm/bgm.wav';
  const file = path.join(publicRoot, rel);
  if (!fs.existsSync(file)) writeWav(file, synthBgm());
  return rel;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2] || 'public/bgm/bgm.wav';
  const t = Date.now();
  writeWav(out, synthBgm());
  console.log(`✓ ${out} (${(LEN / SR).toFixed(1)}秒, ${Date.now() - t}ms)`);
}
