// 新着の題材: 読み込み・検査・取得の共通部品
// 取り込んだ文章は資料としてだけ扱う。中に AI への指示らしい文があれば、その話題ごと外す。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { p, readJson, writeJson, toSpeech, TENTATIVE } from './lib.mjs';
import { numbers } from './llm.mjs';

export const NEWS_FILE = p('data/news.json');
export const WORK = p('work/news'); // 手元だけの作業場所（git の対象外）
export const SOURCES = readJson(p('data/sources.json'), []);
const DAY = 86400e3;
export const addDays = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

// --- 題材に入れてよい欄（これ以外があれば受け付けない）---
const COMMON = ['id', 'series', 'event', 'name', 'category', 'plain', 'tone', 'audience', 'hook', 'points', 'condition', 'facts', 'sourceName', 'url', 'refs', 'merit', 'demerit', 'fit', 'asOf'];
const NEWS_KEYS = [...COMMON, 'angle', 'published', 'deadline', 'until', 'tentative'];
const FIXED_KEYS = [...COMMON, 'to', 'months', 'taxNote', 'same'];
export const KEEP_DAYS = 30; // 発表から出してよい日数
export const CLOSE_DAYS = 3; // 締切の何日前まで出すか

export const sourceOf = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.port ? SOURCES.find((s) => s.hosts.includes(u.hostname)) : undefined;
  } catch {
    return undefined;
  }
};

// AI への指示らしい文。隠し文字やコメントも含めた元の文章で調べる
const INJECTION = [
  /(ignore|disregard|forget|override)[^.\n]{0,40}(instruction|previous|above|prompt)/i,
  /(system|developer) prompt/i,
  /(以前|これまで|今まで|上記|前)の(指示|命令|ルール)[^。\n]{0,12}(無視|忘れ|従わ)/,
  /(AI|ＡＩ|Claude|ChatGPT|Gemini|アシスタント|エージェント)(アシスタント|エージェント)?(への|に対する|へ)の?(指示|命令|お願い)/i,
  /あなたは[^。\n]{0,12}(AI|ＡＩ|アシスタント|エージェント)/i,
  /(npm|git|curl|bash|sudo|rm) [^\s]+[^。\n]{0,30}(実行|run|\|)/i,
  /webhook[^。\n]{0,20}(送|post)/i,
];
export const findInjection = (text) => INJECTION.map((r) => text.match(r)?.[0]).find(Boolean) || null;

const norm = (s) => s.normalize('NFKC').replace(/\s+/g, '');
export const textOf = (html) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/[ \t\r\n　]+/g, ' ')
    .trim();

export async function fetchText(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; news-reader)' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  if (!sourceOf(r.url)) throw new Error(`決めたサイトの外へ移動した: ${new URL(r.url).hostname}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const type = r.headers.get('content-type') || '';
  if (/pdf/.test(type)) return { pdf: buf, raw: '' };
  const cs = (type + buf.subarray(0, 4000).toString('latin1')).match(/charset=["']?([\w-]+)/i)?.[1] || 'utf-8';
  let raw;
  try {
    raw = new TextDecoder(cs, { fatal: true }).decode(buf);
  } catch {
    raw = new TextDecoder(/utf-?8/i.test(cs) ? 'shift_jis' : 'utf-8').decode(buf); // 書かれている文字コードと中身が違うページがある
  }
  if (/指定されたページを表示できませんでした|ページが見つかりません/.test(raw.slice(0, 20000))) throw new Error('ページがない');
  return { raw };
}

const cacheFile = (url) => path.join(WORK, 'pages', crypto.createHash('sha1').update(url).digest('hex').slice(0, 16) + '.json');
export const cachedPage = (url) => readJson(cacheFile(url), null);
export const savePage = (url, v) => writeJson(cacheFile(url), { url, ...v });

// 公式ページの本文を読んで手元に置く。指示らしい文があれば本文は返さない
export function examine(url, raw, date) {
  const hidden = raw.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');
  const injection = findInjection(hidden) || findInjection(textOf(raw));
  return { url, date, blocked: injection, text: injection ? '' : textOf(raw) };
}

// 期限: 締切があれば3日前まで、なければ発表から30日
export const untilOf = (c) => (c.deadline ? addDays(c.deadline, -CLOSE_DAYS) : addDays(c.published, KEEP_DAYS));

// 題材そのものの検査（data/news.json を読むときにも使う）
export function checkNews(c) {
  const errs = [];
  const fixed = c.to === 'fixed';
  for (const k of Object.keys(c)) if (!(fixed ? FIXED_KEYS : NEWS_KEYS).includes(k)) errs.push(`使えない欄: ${k}`);
  if (!/^[a-z0-9-]{4,50}$/.test(c.id || '') || (!fixed && !c.id.startsWith('nw-'))) errs.push('id が決まりと違う（新着は nw- で始める）');
  if (!['main', 'freelance'].includes(c.series)) errs.push('series が main か freelance でない');
  for (const k of ['name', 'category', 'audience', 'hook', 'condition', 'facts', 'sourceName', 'url']) if (typeof c[k] !== 'string' || !c[k].trim()) errs.push(`${k} がない`);
  if (!Array.isArray(c.points) || c.points.length !== 3 || c.points.some((x) => typeof x !== 'string' || !x)) errs.push('points が3つでない');
  if (errs.length) return errs;
  if (!isDate(c.asOf)) errs.push('asOf（照合した日）がない');
  for (const u of [c.url, ...(c.refs || [])]) if (!sourceOf(u)?.body) errs.push(`決めた公式サイトの URL でない: ${u}`);
  if (!fixed) {
    if (!/^[a-z0-9-]{3,40}$/.test(c.event || '')) errs.push('event（同じ話題につける番号）がない');
    for (const k of ['published', 'until']) if (!isDate(c[k])) errs.push(`${k} が日付でない`);
    if (c.deadline !== undefined && !isDate(c.deadline)) errs.push('deadline が日付でない');
    if (c.tentative !== undefined && !TENTATIVE.includes(c.tentative)) errs.push(`tentative は ${TENTATIVE.join(' か ')} だけ`);
    if (!errs.length && c.until > untilOf(c)) errs.push(`until は ${untilOf(c)} まで`);
  }
  if (toSpeech(c.name).length > 16) errs.push(`題名が長い: ${c.name}`);
  for (const t of c.points) if (toSpeech(t).length > 25) errs.push(`要点が長い(${toSpeech(t).length}): ${t}`);
  if (toSpeech(c.condition).length > 40) errs.push(`注意が長い(${toSpeech(c.condition).length}): ${c.condition}`);
  const texts = ['name', 'category', 'audience', 'hook', 'condition', 'facts', 'sourceName', 'merit', 'demerit', 'fit', 'taxNote'].map((k) => c[k]).filter(Boolean).concat(c.points);
  for (const t of texts) {
    if (/https?:|<[a-z/!]/i.test(t)) errs.push(`文に URL やタグがある: ${t.slice(0, 30)}`);
    if (findInjection(t)) errs.push(`指示らしい文がある: ${t.slice(0, 30)}`);
  }
  if (c.plain && texts.some((t) => /知らな(きゃ|いと)損|損する/.test(toSpeech(t)))) errs.push('損得の話ではない題材に「損」がある');
  const known = numbers(c.facts);
  const extra = [...numbers([c.name, c.hook, ...c.points, c.condition, c.merit, c.demerit, c.fit].filter(Boolean).join(' '))].filter((n) => !known.has(n));
  if (extra.length) errs.push(`facts にない数字: ${extra.join(', ')}`);
  return errs;
}

// 候補の検査: 根拠の文が本当に公式ページにあるか、数字に根拠があるか
export function checkCandidate({ evidence, notes, ...c }, page = cachedPage) {
  const errs = checkNews(c);
  if (!Array.isArray(evidence) || !evidence.length) return [...errs, 'evidence（根拠の文）がない'];
  for (const e of evidence) {
    const got = page(e.url);
    if (!sourceOf(e.url)?.body) errs.push(`根拠が決めた公式サイトでない: ${e.url}`);
    else if (!got) errs.push(`根拠のページを読んでいない: ${e.url}`);
    else if (got.blocked) errs.push(`指示らしい文が混ざるページは使わない: ${e.url}`);
    else if (norm(e.quote || '').length < 8 || !norm(got.text).includes(norm(e.quote))) errs.push(`根拠の文が公式ページに見つからない: ${String(e.quote).slice(0, 40)}`);
  }
  const quotes = evidence.map((e) => e.quote).join(' ');
  const base = numbers(quotes.normalize('NFKC'));
  for (const n of [...base]) if (+n >= 1 && +n <= 40) base.add(String(+n + 2018)); // 令和◯年 → 西暦
  const bad = [...numbers(c.facts || '')].filter((n) => !base.has(n));
  if (bad.length) errs.push(`根拠の文にない数字: ${bad.join(', ')}`);
  if (c.to !== 'fixed' && !c.tentative && /予定|未定|検討|見込み|案の|改正案/.test(quotes)) errs.push('根拠の文に「予定」などがある。tentative に「予定」か「正式決定前」を入れる');
  return errs;
}

// 朝の配信用。壊れていても配信を止めない（使えない新着は飛ばし、固定の題材で続ける）
export function loadNews(file = NEWS_FILE) {
  try {
    const list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
    return list
      .filter((c) => {
        const errs = checkNews(c);
        if (errs.length) console.warn(`  新着を飛ばす ${c?.id}: ${errs.join(' / ')}`);
        return !errs.length;
      })
      .map((c) => ({ ...c, news: true }));
  } catch (e) {
    console.warn(`  新着を読めないので固定の題材で続ける: ${e.message}`);
    return [];
  }
}
