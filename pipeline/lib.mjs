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
    title: 'フリーランスのお金と仕事の知恵',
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

// 題材ごとの表示の違い（印の無い題材＝公的制度のシリーズは従来どおり）
//   tip: 豆知識 / plain: 損得の話ではないので「知らなきゃ損」を出さない / tone: general=税金以外の制度, health=健康
const TONE_DISCLAIMER = {
  general: '最新の要件は、出典の公式HPで確認してください',
  health: '一般的な目安です。体調が気になるときは医師に相談してください',
};
export const TIP_NOTE = '公的な情報ではなく、仕事の工夫の一例です';
export const disclaimerOf = (seed) => (seed.tip ? TIP_NOTE : TONE_DISCLAIMER[seed.tone] || DISCLAIMER);
// 損得の話ではない題材では、シリーズ名の「知らなきゃ損する」も出さない
const PLAIN_TITLE = { main: '知っておきたい公的制度' };
export const seriesOf = (seed) => (noLoss(seed) && PLAIN_TITLE[SERIES_ID]) || SERIES;
export const noLoss = (seed) => !!(seed.tip || seed.plain); // 「知らなきゃ損」を出さない題材
// 画面の部品に渡す表示の指定。何も無いときは部品側の既定（従来の表示）になる
export const lookOf = (seed) => ({
  ...(noLoss(seed) && { badge: seed.tip ? '豆知識' : '知っておこう', noteLabel: '気をつけること' }),
  splitMarks: true, // 「対象外」はチェックにしない
  ...(seed.news && { marks: marksOf(seed) }),
});

// 新着の題材の印。画像・紙芝居・4コマ・動画のすべてに出す
//   asOf: 公式ページと照合した日 / tentative: 正式に決まっていない内容を含むときだけ「予定」か「正式決定前」
export const TENTATIVE = ['予定', '正式決定前'];
export const asOfLabel = (seed) => `${Number(seed.asOf.slice(5, 7))}月${Number(seed.asOf.slice(8, 10))}日時点`;
export const marksOf = (seed) => ['新着', asOfLabel(seed), ...(seed.tentative ? [seed.tentative] : [])];
// 投稿文に必ず入れる一文
export const newsNote = (seed) =>
  `※${asOfLabel(seed)}の情報です。${seed.tentative === '予定' ? '予定の内容を含み、変わることがあります。' : seed.tentative ? '正式決定前の内容を含み、変わることがあります。' : ''}`;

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
