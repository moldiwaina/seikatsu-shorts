// フリーランス版の題材選び（副作用なし。公的制度のシリーズは run.mjs の従来の選び方のまま）
// 順番: まだ出していないもの → 時期が合うもの → 前回から日がたったもの
// 制約: 同じ分野は2日続けない / 豆知識は4日に1回
const TIP_EVERY = 4;
const REST_DAYS = 90; // 出してから90日以内のものは、時期が合っても後回し

export function pickFreelance(seeds, history, date) {
  const pool = seeds.filter((s) => s.verified || s.tip);
  const byId = new Map(pool.map((s) => [s.id, s]));
  const past = history.filter((h) => byId.has(h.id));
  const last = new Map(); // id → 最後に出した日
  for (const h of past) if (h.date > (last.get(h.id) || '')) last.set(h.id, h.date);

  // 最後の豆知識より後に出した題材の数で、豆知識の番かどうかを決める
  const sinceTip = past.length - 1 - past.findLastIndex((h) => byId.get(h.id).tip);
  const tipTurn = sinceTip >= TIP_EVERY - 1;
  const lastCategory = byId.get(past.at(-1)?.id)?.category;

  const month = Number(date.slice(5, 7));
  const season = (s) => (!s.months?.length ? 1 : s.months.includes(month) ? 0 : 2); // 0=今が時期 1=いつでも 2=時期外れ
  const recent = (s) => last.has(s.id) && Date.parse(date) - Date.parse(last.get(s.id)) < REST_DAYS * 86400e3;
  const rest = {}; // 分野ごとの未配信の残り。多い分野から出して、終わりに同じ分野が固まるのを防ぐ
  for (const s of pool) if (!last.has(s.id)) rest[s.category] = (rest[s.category] || 0) + 1;

  const kind = pool.filter((s) => !!s.tip === tipTurn);
  const fresh = kind.filter((s) => s.category !== lastCategory);
  const list = fresh.length ? fresh : kind.length ? kind : pool;
  return [...list].sort(
    (a, b) =>
      last.has(a.id) - last.has(b.id) ||
      recent(a) - recent(b) ||
      (recent(a) ? 0 : season(a) - season(b)) ||
      (last.get(a.id) || '').localeCompare(last.get(b.id) || '') ||
      (rest[b.category] || 0) - (rest[a.category] || 0),
  )[0];
}
