// Jグランツ公開API（認証不要・無料）から受付中の補助金を収集して data/jgrants.json に保存する。
// 主に「個人事業主・小規模事業者向け」シリーズの題材候補。個人向け制度は data/seeds.json を手動管理。
import { p, writeJson } from './lib.mjs';

const API = 'https://api.jgrants-portal.go.jp/exp/v1/public/subsidies';
const KEYWORDS = (process.env.JGRANTS_KEYWORDS || '子育て,住宅,省エネ,創業,小規模事業者').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const stripHtml = (h = '') => h.replace(/<br\s*\/?>/g, '\n').replace(/<\/p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\n{2,}/g, '\n').trim();

async function getJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
      console.warn(`HTTP ${r.status} ${url}`);
    } catch (e) {
      console.warn(`fetch失敗(${i + 1}/3): ${e.message}`);
    }
    await sleep(2000 * (i + 1));
  }
  return null;
}

const seen = new Map();
for (const kw of KEYWORDS) {
  const q = new URLSearchParams({ keyword: kw, sort: 'acceptance_end_datetime', order: 'ASC', acceptance: '1' });
  const j = await getJson(`${API}?${q}`);
  for (const s of j?.result ?? []) if (!seen.has(s.id)) seen.set(s.id, { ...s, keyword: kw });
  await sleep(500);
}

const out = [];
for (const s of [...seen.values()].slice(0, 40)) {
  const d = (await getJson(`${API}/id/${s.id}`))?.result?.[0];
  await sleep(300);
  if (!d) continue;
  if (d.acceptance_end_datetime && new Date(d.acceptance_end_datetime) < new Date()) continue; // 締切済みは除外
  out.push({
    id: `jg-${s.id}`,
    name: d.title,
    category: '補助金',
    audience: d.target_number_of_employees || '事業者',
    area: d.target_area_search,
    maxLimit: d.subsidy_max_limit || null,
    deadline: d.acceptance_end_datetime,
    facts: stripHtml(d.detail).slice(0, 1500),
    sourceName: 'Jグランツ（デジタル庁）',
    url: `https://www.jgrants-portal.go.jp/subsidy/${s.id}`,
  });
}
writeJson(p('data/jgrants.json'), out);
console.log(`Jグランツ: ${out.length}件を data/jgrants.json に保存`);
