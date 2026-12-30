// 公式の新着の見出しを集める（題材には何も足さない）: npm run news:collect [-- --since=2026-12-20]
import path from 'node:path';
import { p, readJson, writeJson, today } from './lib.mjs';
import { SOURCES, WORK, NEWS_FILE, addDays, fetchText, findInjection, sourceOf, textOf } from './news.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const STATE = path.join(WORK, 'state.json');
if ('done' in args) { // その回の確認が終わった印。次回はここから後の見出しを集める
  writeJson(STATE, { lastRun: today() });
  console.log(`確認ずみにした: ${today()}`);
  process.exit(0);
}
const state = readJson(STATE, {});
const since = args.since || (state.lastRun ? addDays(state.lastRun, -1) : addDays(today(), -7));
const NOISE = /採用|職員の?募集|期間業務|議事録|議事次第|議事要旨|開催|入札|調達|落札|公募|採択|統計|月報|速報|概況|人事|幹部|会見|挨拶|検討会|審議会|分科会|部会|懇談会|ワーキンググループ|有識者|委員会|協議会|意見招請|機構・定員|予算|政策評価|告示第|事業者数|集計結果|試験|シンポジウム|セミナー|ログ|プロトタイプ|相場|酒類|行政処分|ダッシュボード|インフォ（|動向|届出情報|標準化|標準仕様|内示|重大製品事故|重大事故|許可を取り消し|源内|動画/;

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const jst = (s) => {
  const t = Date.parse(s.replace(/:Z$/, 'Z')); // e-Gov は「15:00:Z」の形で出す
  return Number.isNaN(t) ? '' : new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
};
const parse = {
  rss: (raw) =>
    [...raw.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].map(([b]) => {
      const tag = (t) => b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() || '';
      return { title: tag('title'), url: tag('link') || b.match(/<link[^>]*href="([^"]+)"/)?.[1] || '', date: jst(tag('dc:date') || tag('pubDate') || tag('updated') || tag('published')) };
    }),
  nta: (raw) => [...raw.matchAll(/令和(\d+)年(\d+)月(\d+)日<\/th>\s*<td>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ title: m[5], url: m[4], date: iso(+m[1] + 2018, m[2], m[3]) })),
  nenkin: (raw) => [...raw.matchAll(/<a[^>]*href="(\/oshirase\/taisetu\/\w+\/(\d{4})\/\d{6}\/(\d{2})(\d{2})\w*\.html)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ title: m[5], url: m[1], date: iso(m[2], m[3], m[4]) })),
  cfa: (raw) => [...raw.matchAll(/<a\s+href="([^"]+)"[^>]*card__box[\s\S]*?card__title">([\s\S]*?)<\/h3>[\s\S]*?datetime="([\d-]+)"/g)].map((m) => ({ title: m[2], url: m[1], date: m[3] })),
  shienkin: (raw) => [...raw.matchAll(/news_date">(\d{4})年(\d+)月(\d+)日<\/span><span><a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ title: m[5], url: m[4], date: iso(m[1], m[2], m[3]) })),
};

const items = [], failed = [], blocked = [];
for (const s of SOURCES) {
  try {
    const { raw } = await fetchText(s.list);
    const all = parse[s.type](raw);
    if (!all.length) throw new Error('見出しを読み取れない（ページの作りが変わった可能性）');
    for (const x of all) {
      const title = textOf(x.title);
      x.url = x.url.replace(/&amp;/g, '&');
      if (!x.date || x.date < since || NOISE.test(title)) continue;
      if (findInjection(title)) { blocked.push({ source: s.name, url: new URL(x.url, s.list).href }); continue; }
      items.push({ date: x.date, source: s.name, title, url: new URL(x.url, s.list).href, use: sourceOf(new URL(x.url, s.list).href)?.body ? '本文も使える' : '見出しとリンクだけ' });
    }
  } catch (e) {
    failed.push({ source: s.name, reason: e.message });
  }
  await new Promise((r) => setTimeout(r, 1000));
}
const uniq = [...new Map([...items].sort((a, b) => a.title.length - b.title.length).map((i) => [i.url, i])).values()] // 同じページは題名が長いほうを残す
 .sort((a, b) => b.date.localeCompare(a.date));
const news = readJson(NEWS_FILE, []);
const active = news.filter((n) => n.until >= today()).map((n) => ({ id: n.id, series: n.series, event: n.event, name: n.name, until: n.until }));
const stale = ['seeds', 'freelance'].flatMap((f) => readJson(p(`data/${f}.json`), []).filter((s) => s.verified && s.verified < addDays(today(), -365)).map((s) => ({ id: s.id, name: s.name, verified: s.verified })));
writeJson(path.join(WORK, 'headlines.json'), { date: today(), since, items: uniq, failed, blocked, active, stale });
console.log(`${since} 以降の見出し ${uniq.length}件（work/news/headlines.json）`);
for (const i of uniq) console.log(`${i.date} [${i.source}${i.use.startsWith('見出し') ? '・見出しだけ' : ''}] ${i.title.slice(0, 70)} ${i.url}`);
for (const f of failed) console.log(`⚠ 取れなかった: ${f.source}（${f.reason}）`);
for (const b of blocked) console.log(`⚠ 指示らしい文があり外した: ${b.source} ${b.url}`);
if (active.length) console.log('すでに入っている新着: ' + active.map((a) => `${a.id}(${a.event}, ${a.until}まで)`).join(' / '));
if (stale.length) console.log(`照合から1年たった固定の題材 ${stale.length}件: ` + stale.slice(0, 5).map((s) => s.id).join(', '));
