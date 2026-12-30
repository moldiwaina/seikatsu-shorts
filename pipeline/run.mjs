// 1本生成: 題材選定 → 台本(LLM) → 音声(VOICEVOX) → Remotionレンダリング → Discord通知 → 履歴更新
// 使い方: node pipeline/run.mjs [--topic=<seed id>] [--source=seeds|jgrants] [--only=video,cards,kamishibai,manga] [--no-render] [--no-notify]
import fs from 'node:fs';
import path from 'node:path';
import { p, readJson, writeJson, loadEnv, today, disclaimerOf, lookOf, marksOf, seriesOf, SERIES, SERIES_ID, SERIES_CONFIG } from './lib.mjs';
import { generateScript, buildSegments } from './llm.mjs';
import { synthesizeAll, speakerCredit, readingDuration } from './tts.mjs';
import { ensureBgm } from './bgm.mjs';
import { notifyDiscord } from './notify.mjs';
import { buildCards, buildSlides, buildManga } from './formats.mjs';
import { loadNews } from './news.mjs';
import { renderAll } from './render.mjs';
import { pickTopic } from './select.mjs';

loadEnv();
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));

// --- 題材選定: 承認ずみの新着があれば先に、なければ固定の題材（選び方は select.mjs）---
const historyFile = p('data/history.json');
const history = readJson(historyFile, []);
const source = args.source || process.env.TOPIC_SOURCE || 'seeds';
// seeds は公式HPで照合済み(verified)のものだけ自動選択。未照合は --topic 指定時のみ使える
const pool = (source === 'jgrants' ? readJson(p('data/jgrants.json'), []) : readJson(p(SERIES_CONFIG[SERIES_ID].seeds), [])).filter(
  (s) => source === 'jgrants' || s.verified || s.tip || args.topic,
);
if (!pool.length) throw new Error(`題材がありません (${source})`);
const freelance = SERIES_ID === 'freelance' && source === 'seeds';
const news = source === 'seeds' ? loadNews() : [];
// もう片方のシリーズの題材（同じ内容が近い日に重ならないように見る）
const others = source === 'seeds' ? Object.entries(SERIES_CONFIG).flatMap(([id, c]) => (id === SERIES_ID ? [] : readJson(p(c.seeds), []))) : [];
const seed = args.topic ? [...pool, ...news].find((s) => s.id === args.topic) : pickTopic({ series: SERIES_ID, seeds: pool, others, news, history, date: today() });
if (!seed) throw new Error(`題材が見つかりません: ${args.topic}`);
console.log(`📌 [${SERIES}] 題材: ${seed.name} (${seed.id})`);

// --- 台本 ---
const providers = source === 'jgrants' ? ['gemini', 'openai'] : undefined; // Jグランツはテンプレ台本がないためLLM必須
// 2周目からは前回の見出しと要点を渡し、違う切り口で書かせる（記録が無い古い回は、題材データの文を前回とみなす）
const before = freelance ? history.findLast((h) => h.id === seed.id) : null;
const previous = before ? { hook: before.hook || seed.hook, points: before.points || seed.points } : null;
const { script, provider, log } = await generateScript(seed, { providers, previous });
log.forEach((l) => console.warn('  ' + l));
console.log(`📝 台本: ${provider}`);

// --- 音声 --- AUDIO_MODE=bgm（既定: 声なし・BGMのみ） / voice（VOICEVOX読み上げ）
const audioMode = process.env.AUDIO_MODE || 'bgm';
const slug = `${today()}-${seed.id}`;
const outDir = p('out', slug);
fs.mkdirSync(outDir, { recursive: true });
const raw = buildSegments(script, seed);
let segments, voiced, bgm = null;
if (audioMode === 'voice') {
  ({ segments, voiced } = await synthesizeAll(raw, `audio/${slug}`, p('public')));
  segments.forEach((s) => (s.durationSec = +(s.durationSec + 0.25).toFixed(3))); // 区切りの間
} else {
  segments = raw.map((s) => ({ ...s, audio: null, durationSec: +readingDuration(s.text).toFixed(3) }));
  voiced = false;
  bgm = ensureBgm(p('public'));
}
console.log(`🔊 音声: ${voiced ? 'VOICEVOX' : bgm ? 'BGMのみ' : '無音'} / 合計${segments.reduce((a, s) => a + s.durationSec, 0).toFixed(1)}秒`);

const props = {
  series: seriesOf(seed),
  topic: seed.name,
  category: seed.category,
  sourceName: seed.sourceName,
  disclaimer: disclaimerOf(seed),
  ...lookOf(seed),
  credit: voiced ? await speakerCredit() : '',
  segments,
  bgm,
};
writeJson(path.join(outDir, 'props.json'), props);

const meta = { topic: seed.name, id: seed.id, url: seed.url, ...(seed.refs && { refs: seed.refs }), ...(seed.tip && { tip: true }), ...(seed.news && { marks: marksOf(seed) }), provider, memo: seed.merit ? { merit: seed.merit, demerit: seed.demerit, fit: seed.fit, taxNote: seed.taxNote } : null, voiced, audio: voiced ? 'voice' : bgm ? 'bgm' : 'silent', ...script };
if (voiced && !meta.description.includes('VOICEVOX')) meta.description += `\n${props.credit}`;
writeJson(path.join(outDir, 'meta.json'), meta);
fs.writeFileSync(path.join(outDir, 'post.txt'), `${meta.title} #Shorts\n\n${meta.description}\n\n${meta.hashtags.join(' ')}\n`);
// 画像・紙芝居・漫画の投稿用キャプション（音声クレジット不要）
fs.writeFileSync(path.join(outDir, 'caption.txt'), `${meta.title}\n\n${script.description}\n\n保存して見返してね📌\n${meta.hashtags.join(' ')}\n`);

// --- レンダリング（動画・画像・紙芝居・漫画）---
const only = new Set(String(args.only || 'video,cards,kamishibai,manga').split(','));
let files = { video: null, cards: [], kamishibai: [], manga: [] };
if (!args['no-render']) {
  files = await renderAll({
    outDir,
    video: only.has('video') ? props : null,
    cards: only.has('cards') ? buildCards(script, seed) : null,
    slides: only.has('kamishibai') ? buildSlides(segments, seed) : null,
    manga: only.has('manga') ? buildManga(script, seed) : null,
  });
}

// --- 通知 ---
if (!args['no-notify']) {
  const runUrl = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : '';
  try {
    await notifyDiscord({ files, meta, runUrl });
  } catch (e) {
    console.error('通知失敗（動画は成果物に残っています）:', e.message);
  }
}

history.push({ id: seed.id, date: today(), provider, ...(seed.news && { news: true, series: SERIES_ID, event: seed.event }), ...(freelance && { hook: script.hook, points: script.points }) });
writeJson(historyFile, history);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `slug=${slug}\n`);
