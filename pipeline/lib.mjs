import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const p = (...xs) => path.join(ROOT, ...xs);

// シリーズ（題材ファイル・タイトル・通知先）。--series=freelance か環境変数 SERIES_ID で切り替え
export const SERIES_CONFIG = {
  main: {
    title: '知らなきゃ損する公的制度',
    seeds: 'data/seeds.json',
    webhookEnv: 'DISCORD_WEBHOOK_URL',
    disclaimer: '最新の申請要件は各自治体・省庁の公式HPをご確認ください',
  },
  freelance: {
    title: 'フリーランスの節税・公的制度',
    seeds: 'data/freelance.json',
    webhookEnv: 'DISCORD_WEBHOOK_URL_FREELANCE',
    disclaimer: '最新の要件は国税庁・各省庁の公式HPで確認し、個別の判断は税理士・税務署へ',
  },
};
const argSeries = process.argv.find((a) => a.startsWith('--series='))?.split('=')[1];
export const SERIES_ID = argSeries || process.env.SERIES_ID || 'main';
if (!SERIES_CONFIG[SERIES_ID]) throw new Error(`不明なシリーズ: ${SERIES_ID}（${Object.keys(SERIES_CONFIG).join(' / ')}）`);
export const SERIES = SERIES_CONFIG[SERIES_ID].title;
export const DISCLAIMER = SERIES_CONFIG[SERIES_ID].disclaimer;

// .env を（あれば）読み込む。依存パッケージなし。
export function loadEnv() {
  const f = p('.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

export const readJson = (f, fallback) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback);
export const writeJson = (f, v) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
};

// 【強調】記号を外した読み上げ用テキスト
export const toSpeech = (s) => s.replace(/[【】]/g, '');

export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // JST
