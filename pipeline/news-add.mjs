// 本人が選んだ候補だけを題材に足す: npm run news:add -- --file=work/news/candidates.json --pick=id1,id2 [--check]
import { p, readJson, writeJson, today } from './lib.mjs';
import { NEWS_FILE, addDays, checkCandidate } from './news.mjs';

export function addPicked({ candidates, pick, news, seeds, history, date, page }) {
  const added = [], skipped = [], errors = [];
  const ids = new Set([...news, ...seeds.main, ...seeds.freelance, ...history].map((x) => x.id));
  for (const id of pick) {
    const c = candidates.find((x) => x.id === id);
    if (!c) { errors.push(`${id}: 候補にない`); continue; }
    if (ids.has(id)) { skipped.push(`${id}: もう入っている`); continue; }
    const errs = checkCandidate(c, page);
    if (errs.length) { errors.push(`${id}: ${errs.join(' / ')}`); continue; }
    const { evidence, notes, ...item } = c;
    if (item.to === 'fixed') {
      const { to, series, event, asOf, ...seed } = item;
      if (series === 'freelance' && !(seed.merit && seed.demerit && seed.fit)) { errors.push(`${id}: 損得のメモ（merit・demerit・fit）がない`); continue; }
      seeds[series].push({ ...seed, verified: asOf });
    } else {
      if (item.until < date) { errors.push(`${id}: 期限切れ`); continue; }
      const same = news.find((n) => n.event === item.event && n.until >= date && (n.series === item.series || !(n.angle && item.angle)));
      if (same) { skipped.push(`${id}: 同じ話題が入っている（${same.id}）`); continue; }
      news.push(item);
    }
    ids.add(id);
    added.push(id);
  }
  return { added, skipped, errors, news: news.filter((n) => n.until >= addDays(date, -60)) };
}

if (import.meta.main ?? process.argv[1]?.endsWith('news-add.mjs')) {
  const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
  const candidates = readJson(args.file ? (String(args.file).startsWith('/') ? args.file : p(args.file)) : p('work/news/candidates.json'), []);
  if (args.check) {
    let ng = 0;
    for (const c of candidates) { const e = checkCandidate(c); ng += !!e.length; console.log(`${e.length ? 'NG' : 'OK'} ${c.id} ${c.name}${e.length ? '\n   ' + e.join('\n   ') : ''}`); }
    process.exit(ng ? 1 : 0);
  }
  const files = { main: p('data/seeds.json'), freelance: p('data/freelance.json') };
  const seeds = { main: readJson(files.main, []), freelance: readJson(files.freelance, []) };
  const before = { main: seeds.main.length, freelance: seeds.freelance.length };
  const pick = String(args.pick === true || !args.pick ? '' : args.pick).split(',').filter(Boolean);
  const r = addPicked({ candidates, pick, news: readJson(NEWS_FILE, []), seeds, history: readJson(p('data/history.json'), []), date: today() });
  r.skipped.forEach((x) => console.log('飛ばした ' + x));
  if (r.errors.length) { console.error('問題があるので何も足さない:\n' + r.errors.join('\n')); process.exit(1); }
  if (!r.added.length) console.log('足すものはない（何も変えていない）');
  else {
    writeJson(NEWS_FILE, r.news);
    for (const k of ['main', 'freelance']) if (seeds[k].length !== before[k]) writeJson(files[k], seeds[k]);
    console.log('足した: ' + r.added.join(', '));
  }
}
