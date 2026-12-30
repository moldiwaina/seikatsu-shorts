// 1つの台本から各フォーマットの描画用propsを組み立てる
import { seriesOf, disclaimerOf, lookOf } from './lib.mjs';

const common = (seed) => ({ series: seriesOf(seed), topic: seed.name, category: seed.category, sourceName: seed.sourceName, disclaimer: disclaimerOf(seed), ...lookOf(seed) });

// 画像投稿: cards が1枚なら「まとめ1枚」、複数なら 表紙 + 各カード
export function buildCards(script, seed) {
  const c = common(seed);
  if (script.cards.length === 1) {
    const only = script.cards[0];
    return [{ ...c, mode: 'single', hook: script.hook, title: only.title, items: only.items, page: 1, total: 1 }];
  }
  const total = script.cards.length + 1;
  return [
    { ...c, mode: 'cover', hook: script.hook, title: '', items: [], page: 1, total },
    ...script.cards.map((k, i) => ({ ...c, mode: 'card', hook: script.hook, title: k.title, items: k.items, page: i + 2, total })),
  ];
}

// 紙芝居: 動画と同じ区間（ナレーション＝読み上げ文）
export function buildSlides(segments, seed) {
  const c = common(seed);
  let n = 0;
  return segments.map((s, i) => ({
    ...c,
    scene: s.kind,
    text: s.text,
    narration: s.speech,
    pointNo: s.kind === 'point' ? ++n : 0,
    page: i + 1,
    total: segments.length,
  }));
}

export function buildManga(script, seed) {
  return { ...common(seed), panels: script.manga };
}
