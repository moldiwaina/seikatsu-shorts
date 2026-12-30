// 題材選び（副作用なし）
// 新着: 承認ずみで期限内のものを先に出す。3日に1回は固定の題材をはさむ（締切が7日以内なら新着を優先）
// 固定の題材:
// 順番: まだ出していないもの → 時期が合うもの → 前回から日がたったもの
// 制約: 同じ分野は2日続けない / 豆知識は4日に1回 / 同じ内容（same の印が同じ）の題材は、もう片方のシリーズに出してから30日は出さない
const DAY = 86400e3;
const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
const TIP_EVERY = 4;
const REST_DAYS = 90; // 出してから90日以内のものは、時期が合っても後回し

export const EVENT_GAP = 30; // 同じ話題・同じ内容を、もう片方のシリーズに出さない日数

// others: もう片方のシリーズの固定の題材
export function pickFixed(seeds, history, date, others = []) {
  const all = seeds.filter((s) => s.verified || s.tip);
  const sameOf = new Map(others.filter((s) => s.same).map((s) => [s.id, s.same]));
  const blocked = new Set(history.filter((h) => sameOf.has(h.id) && days(h.date, date) < EVENT_GAP).map((h) => sameOf.get(h.id)));
  const open = all.filter((s) => !blocked.has(s.same));
  const pool = open.length ? open : all;
  const byId = new Map(all.map((s) => [s.id, s]));
  const past = history.filter((h) => byId.has(h.id));
  const last = new Map(); // id → 最後に出した日
  for (const h of past) if (h.date > (last.get(h.id) || '')) last.set(h.id, h.date);

  // 最後の豆知識より後に出した題材の数で、豆知識の番かどうかを決める
  const sinceTip = past.length - 1 - past.findLastIndex((h) => byId.get(h.id).tip);
  const tipTurn = pool.some((s) => s.tip) && sinceTip >= TIP_EVERY - 1;
  const lastCategory = byId.get(past.at(-1)?.id)?.category;

  const month = Number(date.slice(5, 7));
  const season = (s) => (!s.months?.length ? 1 : s.months.includes(month) ? 0 : 2); // 0=今が時期 1=いつでも 2=時期外れ
  const recent = (s) => last.has(s.id) && Date.parse(date) - Date.parse(last.get(s.id)) < REST_DAYS * 86400e3;
  const rest = {}; // 分野ごとの未配信の残り。多い分野から出して、終わりに同じ分野が固まるのを防ぐ
  for (const s of pool) if (!last.has(s.id)) rest[s.category] = (rest[s.category] || 0) + 1;

  const kind = pool.filter((s) => !!s.tip === tipTurn);
  // 残りの半分以上が同じ分野になったら、時期より先にその分野を出す（終わりに固まると重複するため）
  const left = kind.filter((s) => !last.has(s.id)).length;
  const crowded = (s) => !last.has(s.id) && rest[s.category] * 2 >= left;
  const fresh = kind.filter((s) => s.category !== lastCategory);
  const list = fresh.length ? fresh : kind.length ? kind : pool;
  return [...list].sort(
    (a, b) =>
      last.has(a.id) - last.has(b.id) ||
      crowded(b) - crowded(a) ||
      recent(a) - recent(b) ||
      (recent(a) ? 0 : season(a) - season(b)) ||
      (last.get(a.id) || '').localeCompare(last.get(b.id) || '') ||
      (rest[b.category] || 0) - (rest[a.category] || 0),
  )[0];
}

export const NEWS_RUN = 2; // 新着を続けて出すのは2日まで（3日に1回は固定の題材）
export const URGENT_DAYS = 7;
export const ANGLE_GAP = 7; // 別の切り口（angle）として承認したものの間隔

// 今日出してよい新着
export function liveNews({ series, news, history, date }) {
  const done = new Set(history.map((h) => h.id));
  return news.filter((n) => {
    if (n.series !== series || done.has(n.id) || date > n.until) return false;
    const other = history.filter((h) => h.event === n.event && h.series !== series).map((h) => h.date).sort().at(-1);
    return !other || days(other, date) >= (n.angle ? ANGLE_GAP : EVENT_GAP);
  });
}

export function pickTopic({ series, seeds, others, news, history, date }) {
  const live = liveNews({ series, news, history, date });
  const urgent = (n) => !!n.deadline && days(date, n.deadline) <= URGENT_DAYS;
  live.sort((a, b) => urgent(b) - urgent(a) || a.until.localeCompare(b.until) || b.published.localeCompare(a.published));
  if (live.length) {
    const ids = new Set(seeds.map((s) => s.id));
    const mine = history.filter((h) => (h.news ? h.series === series : ids.has(h.id)));
    const run = mine.length - 1 - mine.findLastIndex((h) => !h.news); // 直前まで新着が何日続いたか
    if (urgent(live[0]) || run < NEWS_RUN) return live[0];
  }
  return pickFixed(seeds, history, date, others);
}
