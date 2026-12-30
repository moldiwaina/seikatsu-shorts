// フリーランス版の完成条件のテスト（AI・Discord は使わない）: npm test
// 配信の記録は 2026-12-30 時点の写しを使う（本物は毎日増えるので、日付を決めた試算が合わなくなるため）
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SERIES_ID = 'freelance';
process.env.LLM_PROVIDERS = 'template';
const { p, readJson, disclaimerOf, toSpeech } = await import('../pipeline/lib.mjs');
const { pickFixed } = await import('../pipeline/select.mjs');
const { generateScript, validate, buildSegments } = await import('../pipeline/llm.mjs');
const { buildCards, buildSlides, buildManga } = await import('../pipeline/formats.mjs');

const seeds = readJson(p('data/freelance.json'));
const history = readJson(p('test/fixtures/history-2026-12-30.json'));
const byId = new Map(seeds.map((s) => [s.id, s]));
const addDays = (d, n) => new Date(Date.parse(d) + n * 86400e3).toISOString().slice(0, 10);
function simulate(start, days, h = history) {
  const past = [...h];
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    const seed = pickFixed(seeds, past, date);
    past.push({ id: seed.id, date });
    return { date, seed };
  });
}
const seasonal = (s, date) => s.months?.includes(Number(date.slice(5, 7)));

test('1. 90件以上あり、90日で重複なし・同じ分野が続かない・豆知識は4日に1回', () => {
  assert.ok(seeds.filter((s) => s.verified || s.tip).length >= 90);
  assert.equal(byId.size, seeds.length);
  for (const start of ['2026-12-31', '2027-01-10', '2027-04-01', '2027-06-15', '2027-10-01']) {
    const run = simulate(start, 90);
    assert.equal(new Set(run.map((r) => r.seed.id)).size, 90, `${start} 重複`);
    for (let i = 1; i < run.length; i++) assert.notEqual(run[i].seed.category, run[i - 1].seed.category, run[i].date);
    const tips = run.flatMap((r, i) => (r.seed.tip ? [i] : []));
    assert.ok(tips.length >= 22 && tips.length <= 23, `豆知識 ${tips.length}`);
    for (let i = 1; i < tips.length; i++) assert.equal(tips[i] - tips[i - 1], 4);
  }
});

test('2. 税金・制度・健康の題材すべてに公式URLと照合日がある', () => {
  for (const s of seeds.filter((x) => !x.tip)) {
    assert.match(s.verified || '', /^\d{4}-\d{2}-\d{2}$/, s.id);
    for (const u of [s.url, ...(s.refs || [])]) assert.match(new URL(u).hostname, /(\.go\.jp|\.lg\.jp|(^|\.)tax\.metro\.tokyo\.lg\.jp|^www\.pref\.[a-z]+\.jp|kyoukaikenpo\.or\.jp)$/, `${s.id} ${u}`);
    assert.ok(s.merit && s.demerit && s.fit, s.id);
  }
});

test('3. 豆知識は「豆知識」と表示し、公的な情報と誤解させない / 損得でない題材に「知らなきゃ損」が出ない', async () => {
  for (const s of seeds) {
    const { script, log } = await generateScript(s, { providers: ['template'] });
    assert.deepEqual(log, [], `${s.id} ${log}`);
    const seg = buildSegments(script, s);
    const cards = buildCards(script, s), slides = buildSlides(seg, s), manga = buildManga(script, s);
    const all = JSON.stringify([script, seg, cards, slides, manga]);
    if (s.tip) {
      for (const x of [...cards, ...slides, manga]) {
        assert.equal(x.category, '豆知識');
        assert.equal(x.sourceName, '');
        assert.match(x.disclaimer, /^公的な情報ではなく/);
      }
      assert.equal(cards[0].badge, '豆知識');
      assert.match(script.title, /豆知識/);
      assert.doesNotMatch(all, /公式|制度|https?:/, s.id);
    } else assert.ok(script.description.includes(disclaimerOf(s)) && script.description.includes(s.url), s.id);
    if (s.tip || s.plain) assert.doesNotMatch(all, /知らな(きゃ|いと)損/, s.id);
    if (!s.months) continue; // 以前からある12件は長さの対象外
    assert.ok(toSpeech(s.name).length <= 14, `${s.id} 題名が長い`);
    for (const t of s.points) assert.ok(toSpeech(t).length <= 25, `${s.id} ${t} ${toSpeech(t).length}`);
    assert.ok(toSpeech(s.condition).length <= 40, `${s.id} ${s.condition}`);
  }
});

test('4. 題材データにない数字・使わない言葉は、豆知識でも破棄される', async () => {
  const tip = seeds.find((s) => s.tip);
  const make = async (fn) => {
    const { script } = await generateScript(tip, { providers: ['template'] });
    fn(script);
    return validate(script, tip).join();
  };
  assert.equal(await make(() => {}), '');
  assert.match(await make((x) => (x.hook = '【9割】の人が知らない見積書のコツ')), /公式情報にない数字: 9/);
  assert.match(await make((x) => (x.cards[0].items[0] = '売上が200%に増えた')), /公式情報にない数字: 200/);
  assert.match(await make((x) => (x.condition = '公式HPで確認してから使う')), /使わない言葉/);
  assert.match(await make((x) => (x.hook = '知らなきゃ【損】する見積書の書き方')), /使わない言葉/);
});

test('5. 1〜3月は確定申告の時期の題材が、時期外れや通年の題材より先', () => {
  for (const start of ['2027-01-10', '2027-02-01', '2027-03-01']) {
    const run = simulate(start, 20);
    const shown = new Set(history.map((h) => h.id));
    run.forEach(({ date, seed }, i) => {
      // 時期の題材が残っているのに別の題材を選んでよいのは、同じ分野が2日続く場合だけ
      const left = seeds.filter((s) => !s.tip && !shown.has(s.id) && seasonal(s, date) && s.category !== run[i - 1]?.seed.category);
      if (!seed.tip && i > 0 && left.length) assert.ok(seasonal(seed, date), `${date} ${seed.name}`);
      shown.add(seed.id);
    });
    const first = run.filter((r) => !r.seed.tip).slice(0, 7);
    assert.ok(first.every((r) => seasonal(r.seed, r.date)), start);
    assert.ok(first.filter((r) => r.seed.category === '確定申告').length >= 3, start);
  }
});

if (process.argv.includes('--print')) {
  for (const { date, seed } of simulate(process.argv.at(-1).match(/^\d{4}-/) ? process.argv.at(-1) : '2026-12-31', 90)) console.log(`${date}\t${seed.category}\t${seed.name}${seasonal(seed, date) ? '\t(時期)' : seed.months?.length ? '\t(時期外)' : ''}`);
}
export { simulate };
