import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const p = (...xs) => path.join(ROOT, ...xs);

export const DISCLAIMER = '最新の申請要件は各自治体・省庁の公式HPをご確認ください';
export const SERIES = '知らなきゃ損する公的制度';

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
