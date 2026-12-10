// 台本生成: Gemini（主系・無料枠）→ OpenAI gpt-4o-mini（予備）→ テンプレート（APIキー不要）
// どのLLMの出力も「数字の事実チェック」を通らなければ破棄して次へフォールバックする。
import { DISCLAIMER, SERIES, toSpeech } from './lib.mjs';

const SPEECH_MIN = 130; // 読み上げ文字数の下限（約25秒）
const SPEECH_MAX = 290; // 上限（約45秒）

// 台本 → 動画の区間。表示テキスト(text)と読み上げ(speech)を分け、読み上げには「つなぎ」の言葉を足す。
export function buildSegments(script, seed) {
  return [
    { kind: 'hook', text: script.hook, speech: `${toSpeech(script.hook)}。今日は${seed.name}を3つのポイントで解説します。` },
    ...script.points.map((t, i) => ({ kind: 'point', text: t, speech: `${['まず', '次に', '最後に'][i]}、${toSpeech(t)}。` })),
    { kind: 'condition', text: script.condition, speech: `使うときの注意点。${toSpeech(script.condition)}。` },
    { kind: 'cta', text: script.cta, speech: `最新の情報は必ず公式サイトで確認してね。${toSpeech(script.cta)}。` },
  ];
}

function buildPrompt(seed) {
  return `あなたは「${SERIES}」というYouTubeショート/TikTokの台本作家です。
以下の【公式情報】だけを根拠に、30〜45秒の縦型ショート動画の台本をJSONで作ってください。

# 厳守ルール
- 【公式情報】に書かれていない金額・割合・期間・条件を絶対に書かない（誤情報防止）。数字は公式情報にあるものだけ使う。
- 「必ずもらえる」「誰でも」など断定・誇張は禁止。煽りすぎず、でも冒頭2秒で手が止まるフックにする。
- 強調したい語句は【】で囲む（各文1か所まで）。
- hook: 20文字前後。視聴者の損失回避・自分ごと化に訴える。
- points: ちょうど3つ。各25文字以内。
- condition: 受給・利用の主な条件や手続き。40文字以内。
- cta: 保存・フォローを促す一言。20文字以内。
- title: 投稿タイトル。40文字以内。#Shorts は不要。
- description: 概要欄。3〜4行。最後の行に必ず「${DISCLAIMER}」と出典「${seed.sourceName}」を入れる。
- hashtags: 5個。#付き。

# 公式情報（制度名: ${seed.name} / 対象: ${seed.audience} / 出典: ${seed.sourceName}）
${seed.facts}

# 出力形式（JSONのみ）
{"hook":"","points":["","",""],"condition":"","cta":"","title":"","description":"","hashtags":[""]}`;
}

async function gemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY 未設定');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.8 },
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) throw new Error(`Gemini HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return j.candidates?.[0]?.content?.parts?.map((x) => x.text).join('') ?? '';
}

async function openai(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY 未設定');
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      temperature: 0.8,
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) throw new Error(`OpenAI HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return (await r.json()).choices?.[0]?.message?.content ?? '';
}

function template(seed) {
  const tags = ['#知らなきゃ損', '#公的制度', `#${seed.category}`, `#${seed.name.replace(/[（）()・\s]/g, '')}`, '#生活防衛'];
  return JSON.stringify({
    hook: seed.hook || `知らないと損！${seed.name}`,
    points: seed.points,
    condition: seed.condition,
    cta: '保存して見返してね',
    title: `【知らなきゃ損】${seed.name}をざっくり解説`,
    description: `${seed.name}のポイントを30秒で解説。\n対象: ${seed.audience}\n詳細: ${seed.url}\n※${DISCLAIMER}（出典: ${seed.sourceName}）`,
    hashtags: tags,
  });
}

// 全角数字→半角、カンマ除去、漢数字の万/千を簡易展開して数値を抽出
function numbers(text) {
  const t = text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/(\d+)万(\d+)千/g, (_, a, b) => String(+a * 10000 + +b * 1000))
    .replace(/(\d+)千/g, (_, a) => String(+a * 1000));
  const out = new Set();
  for (const m of t.matchAll(/\d+(\.\d+)?/g)) {
    out.add(m[0]);
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 1);
    if (after === '万') out.add(String(Math.round(parseFloat(m[0]) * 10000)));
  }
  return out;
}

export function validate(script, seed) {
  const errs = [];
  if (!script || typeof script !== 'object') return ['JSONでない'];
  for (const k of ['hook', 'condition', 'cta', 'title', 'description']) if (typeof script[k] !== 'string' || !script[k]) errs.push(`${k}がない`);
  if (!Array.isArray(script.points) || script.points.length !== 3) errs.push('pointsが3つでない');
  if (!Array.isArray(script.hashtags)) errs.push('hashtagsがない');
  if (errs.length) return errs;

  const spoken = buildSegments(script, seed).map((x) => x.speech).join('');
  if (spoken.length < SPEECH_MIN || spoken.length > SPEECH_MAX) errs.push(`読み上げ文字数${spoken.length}が範囲外(${SPEECH_MIN}-${SPEECH_MAX})`);

  // 事実チェック: 台本中の数字は公式情報（facts/hook/points/condition）に存在するものだけ許可
  const allowed = numbers([seed.facts, seed.hook, ...(seed.points || []), seed.condition].join(' '));
  for (const n of ['1', '2', '3', '30', '45']) allowed.add(n); // 「3つ」「1か所」等の一般的な数
  const used = numbers([script.hook, ...script.points, script.condition, script.title].join(' '));
  const bad = [...used].filter((n) => !allowed.has(n));
  if (bad.length) errs.push(`公式情報にない数字: ${bad.join(', ')}`);

  if (!script.description.includes(DISCLAIMER)) script.description += `\n※${DISCLAIMER}（出典: ${seed.sourceName}）`;
  if (!script.description.includes(seed.url)) script.description = script.description.replace(`※${DISCLAIMER}`, `詳細: ${seed.url}\n※${DISCLAIMER}`);
  return errs;
}

function parse(text) {
  try {
    return JSON.parse(text.replace(/^```(json)?|```$/gm, '').trim());
  } catch {
    return null;
  }
}

export async function generateScript(seed, { providers } = {}) {
  const prompt = buildPrompt(seed);
  const chain = providers || (process.env.LLM_PROVIDERS || 'gemini,openai,template').split(',');
  const impl = { gemini, openai, template: async () => template(seed) };
  const log = [];
  for (const name of chain) {
    const tries = name === 'template' ? 1 : 2;
    for (let i = 0; i < tries; i++) {
      try {
        const script = parse(await impl[name](prompt));
        const errs = validate(script, seed);
        if (!errs.length) return { script, provider: name, log };
        log.push(`${name}#${i + 1}: 検証NG ${errs.join(' / ')}`);
        if (name === 'template') return { script, provider: name, log }; // テンプレは手書き台本なのでそのまま採用
      } catch (e) {
        log.push(`${name}#${i + 1}: ${e.message}`);
        break; // キー未設定・HTTPエラーは次のプロバイダへ
      }
    }
  }
  throw new Error(`台本生成に全て失敗:\n${log.join('\n')}`);
}
