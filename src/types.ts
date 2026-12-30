export type SegmentKind = 'hook' | 'point' | 'condition' | 'cta';

export type Segment = {
  kind: SegmentKind;
  text: string; // 表示用（【】で強調）
  speech: string; // 読み上げ用
  audio: string | null; // public/ からの相対パス
  durationSec: number;
};

export type ShortProps = {
  series: string;
  topic: string;
  category: string;
  sourceName: string;
  disclaimer: string;
  credit: string; // 例: VOICEVOX:ずんだもん
  segments: Segment[];
  badge?: string;
  noteLabel?: string;
  marks?: string[];
  bgm?: string | null; // public/ からの相対パス（声なしのとき）
};

export type Common = {
  series: string;
  topic: string;
  category: string;
  sourceName: string; // 空なら出典の行を出さない（豆知識）
  disclaimer: string;
  badge?: string; // 既定は「知らなきゃ損！」
  noteLabel?: string; // 既定は「条件・手続き」
  marks?: string[]; // 新着の印（新着・◯月◯日時点・予定）
  splitMarks?: boolean; // 「対象外」の項目を ✕ にする（既定は全部チェック）
};

// 画像投稿（カルーセル）1枚ぶん
export type CardProps = Common & {
  mode: 'cover' | 'card' | 'single';
  hook: string;
  title: string;
  items: string[];
  page: number;
  total: number;
};

// 紙芝居 1枚ぶん
export type SlideProps = Common & {
  scene: 'hook' | 'point' | 'condition' | 'cta';
  text: string;
  narration: string;
  pointNo: number;
  page: number;
  total: number;
};

export type MangaLine = { speaker: 'guest' | 'host'; face: 'normal' | 'happy' | 'surprised' | 'worried' | 'thinking'; text: string };
export type MangaProps = Common & { panels: { lines: MangaLine[] }[] };
