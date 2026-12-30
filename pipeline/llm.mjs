// 台本生成: Gemini（主系・無料枠）→ OpenAI gpt-4o-mini（予備）→ テンプレート（APIキー不要）
// どのLLMの出力も「数字の事実チェック」を通らなければ破棄して次へフォールバックする。
import { SERIES, SERIES_ID, TIP_NOTE, asOfLabel, disclaimerOf, newsNote, noLoss, seriesOf, toSpeech } from './lib.mjs';

const FACES = ['normal', 'happy', 'surprised', 'worried', 'thinking'];
const SPEECH_MIN = 130; // 読み上げ文字数の下限（約25秒）
const SPEECH_MAX = 290; // 上限（約45秒）

// 台本 → 動画の区間。表示テキスト(text)と読み上げ(speech)を分け、読み上げには「つなぎ」の言葉を足す。
export function buildSegments(script, seed) {
  if (seed.tip)
    return [
      { kind: 'hook', text: script.hook, speech: `${toSpeech(script.hook)}。今日の豆知識は「${seed.name}」です。` },
      ...script.points.map((t, i) => ({ kind: 'point', text: t, speech: `${['まず', '次に', '最後に'][i]}、${toSpeech(t)}。` })),
      { kind: 'condition', text: script.condition, speech: `気をつけること。${toSpeech(script.condition)}。` },
      { kind: 'cta', text: script.cta, speech: `自分の仕事に合うところから、試してみてね。${toSpeech(script.cta)}。` },
    ];
  return [
    { kind: 'hook', text: script.hook, speech: `${toSpeech(script.hook)}。今日は${seed.name}を3つのポイントで解説します。` },
    ...script.points.map((t, i) => ({ kind: 'point', text: t, speech: `${['まず', '次に', '最後に'][i]}、${toSpeech(t)}。` })),
    { kind: 'condition', text: script.condition, speech: `${noLoss(seed) ? '気をつけること' : '使うときの注意点'}。${toSpeech(script.condition)}。` },
    { kind: 'cta', text: script.cta, speech: `最新の情報は必ず公式サイトで確認してね。${toSpeech(script.cta)}。` },
  ];
}

// 2周目からの指示。1回の呼び出しの中に足すだけなので、AI の回数は増えない
const againNote = (previous) =>
  previous
    ? `
# 前回の内容（同じ題材の2回目以降。違う切り口で書く）
- 前回の見出し: ${previous.hook}
- 前回の要点: ${previous.points.join(' / ')}
→ hook・points・cards・manga は、前回と違う場面・違う順番・違う言い回しにする。事実と数字は変えず、新しい数字も足さない。
`
    : '';

const FORMAT = `# 出力形式（JSONのみ）
{"hook":"","points":["","",""],"condition":"","cta":"","title":"","description":"","hashtags":[""],
 "cards":[{"title":"","items":[""]}],
 "manga":[{"lines":[{"speaker":"guest","face":"worried","text":""}]},{"lines":[]},{"lines":[]},{"lines":[]}]}`;

// 豆知識: 公的な情報ではない、仕事の工夫
function buildTipPrompt(seed, previous) {
  return `あなたは「${SERIES}」というYouTubeショート/TikTokの台本作家です。
今日は、フリーランスの仕事の工夫を紹介する「豆知識」の回です。以下の【題材】だけを根拠に、30〜45秒の縦型ショート動画の台本と、同じ内容の画像投稿・4コマ漫画の原稿をJSONで作ってください。

# 厳守ルール
- 公的な情報ではない。「公式」「制度」「知らなきゃ損」「知らないと損」という言葉を、どこにも書かない。
- 【題材】に書かれていない金額・割合・日数・回数・実績・統計を絶対に書かない。数字は題材にあるものだけ使う。
- 「必ず」「絶対」「売上が増える」など断定・誇張は禁止。
- 強調したい語句は【】で囲む（各文1か所まで）。
- hook: 20文字前後。よくある困りごとや、今日から試せる工夫が伝わる文。
- points: ちょうど3つ。各25文字以内。
- condition: 気をつけること、または向いていない場合。40文字以内。
- cta: 保存・フォローを促す一言。20文字以内。
- title: 投稿タイトル。最初に「【豆知識】」を付けて40文字以内。#Shorts は不要。
- description: 概要欄。3〜4行。最後の行に必ず「※${TIP_NOTE}」を入れる。
- hashtags: 5個。#付き。「#豆知識」を入れる。
- cards: 画像投稿用。内容量に応じて1〜5枚。各カードは title（15文字以内）と items（1〜4個、各30文字以内の箇条書き）。
- manga: 4コマ漫画。ちょうど4コマ。各コマは lines（1〜2個）。
  各lineは speaker（"guest"=困っているフリーランス / "host"=解説役）、face（"normal","happy","surprised","worried","thinking"のどれか）、text（30文字以内のセリフ）。
  1コマ目で困りごと、2〜3コマ目で工夫、4コマ目で「試してみる」と前向きに終わる。

# 題材（${seed.name} / 対象: ${seed.audience}）
${seed.facts}
- よいこと: ${seed.merit}
- 注意: ${seed.demerit}
- 向いている人: ${seed.fit}
→ よいことだけでなく、注意も cards と manga に入れる。
${againNote(previous)}
${FORMAT}`;
}

// 題材の印ごとに足すルール
function extraRules(seed) {
  return `
# このシリーズの追加ルール
- 税金の前払いや後払いになるだけのものを「得」「安くなる」と書かない。
- 一般的な説明にとどめる。「あなたの場合は経費になります」のように、個別の判断を断定しない。
- 1つの箇条書きに「対象」と「対象外」を混ぜない。対象でないものは、文の終わりを「対象外」にする。
${noLoss(seed) ? '- 損得であおる題材ではない。「知らなきゃ損」「知らないと損」「損する」という言葉を、どこにも書かない。hook は不安をあおらず、落ち着いて役立つ文にする。\n' : ''}${seed.tone === 'health' ? '- 健康の題材。「治る」「予防できる」「効果がある」など、効果や治療をうたわない。目安として紹介する。\n' : ''}`;
}

function newsRules(seed) {
  if (!seed.news) return '';
  return `
# 新着の題材のルール
- ${asOfLabel(seed)}の情報として書く。「速報」「緊急」であおらない。
${seed.tentative ? `- まだ正式に決まっていない内容を含む（${seed.tentative}）。「決定」「確定」と書かない。金額や基準を書くカードでは、title か items のどれかに「${seed.tentative}」と入れる。description にも「${seed.tentative}」と書く。\n` : ''}`;
}

function buildPrompt(seed, previous) {
  if (seed.tip) return buildTipPrompt(seed, previous);
  return `あなたは「${seriesOf(seed)}」というYouTubeショート/TikTokの台本作家です。
以下の【公式情報】だけを根拠に、30〜45秒の縦型ショート動画の台本と、同じ内容の画像投稿・4コマ漫画の原稿をJSONで作ってください。

# 厳守ルール
- 【公式情報】に書かれていない金額・割合・期間・条件を絶対に書かない（誤情報防止）。数字は公式情報にあるものだけ使う。
- 「必ずもらえる」「誰でも」など断定・誇張は禁止。煽りすぎず、でも冒頭2秒で手が止まるフックにする。
- 強調したい語句は【】で囲む（各文1か所まで）。
- hook: 20文字前後。視聴者の損失回避・自分ごと化に訴える。
- points: ちょうど3つ。各25文字以内。
- condition: 受給・利用の主な条件や手続き。40文字以内。
- cta: 保存・フォローを促す一言。20文字以内。
- title: 投稿タイトル。40文字以内。#Shorts は不要。
- description: 概要欄。3〜4行。最後の行に必ず「${disclaimerOf(seed)}」と出典「${seed.sourceName}」を入れる。
- hashtags: 5個。#付き。
- cards: 画像投稿（Instagram等のカルーセル）用。内容量に応じて1〜5枚。1枚で収まるなら1枚でよい。
  各カードは title（15文字以内）と items（1〜4個、各30文字以内の箇条書き）。
- manga: 4コマ漫画。ちょうど4コマ。各コマは lines（1〜2個）。
  各lineは speaker（"guest"=制度を知らない相談者 / "host"=解説役）、face（"normal","happy","surprised","worried","thinking"のどれか）、text（30文字以内のセリフ）。
  1コマ目で困りごと、2〜3コマ目で解説、4コマ目でオチと「公式HPで確認」を自然に入れる。

# 公式情報（制度名: ${seed.name} / 対象: ${seed.audience} / 出典: ${seed.sourceName}）
${seed.facts}
${seed.merit ? `
# 本当の損得（必ず台本に反映する）
- 実際に得すること: ${seed.merit}
- デメリット・注意: ${seed.demerit}
- 向いている人: ${seed.fit}
→「経費になる」「控除になる」だけで終わらせない。払ったお金が戻るのか・掛け捨てか・後で課税されるのか、何がどれだけ得かを視聴者が判断できるように書く。
→ points の少なくとも1つは「実際に得すること」、condition は「デメリット」か「向いていない人」にする。cards・manga にも損得とデメリットを入れる。
` : ''}${extraRules(seed)}${newsRules(seed)}${againNote(previous)}
${FORMAT}`;
}

// 混雑(503)・一時的な制限(429/500)は待って再試行し、それでもダメなら軽量モデルに切り替える
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function gemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY 未設定');
  const models = [process.env.GEMINI_MODEL || 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter((m, i, a) => a.indexOf(m) === i);
  let last;
  for (const model of models) {
    for (const wait of [0, 15000, 45000]) {
      if (wait) await sleep(wait);
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.8 },
        }),
        signal: AbortSignal.timeout(90000),
      }).catch((e) => ({ ok: false, status: 0, text: async () => e.message }));
      if (r.ok) {
        const j = await r.json();
        if (model !== models[0]) console.warn(`  Gemini: ${model} で生成`);
        return j.candidates?.[0]?.content?.parts?.map((x) => x.text).join('') ?? '';
      }
      last = `Gemini(${model}) HTTP ${r.status}: ${(await r.text()).slice(0, 160)}`;
      console.warn(`  ${last.split('\n')[0]}`);
      if (![0, 429, 500, 502, 503, 504].includes(r.status)) throw new Error(last); // キー不正などは再試行しない
    }
  }
  throw new Error(last);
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
  const name = `#${seed.name.replace(/[（）()・？\s]/g, '')}`;
  if (seed.tip)
    return JSON.stringify({
      hook: seed.hook,
      points: seed.points,
      condition: seed.condition,
      cta: '保存して見返してね',
      title: `【豆知識】${seed.name}`,
      description: `フリーランスの仕事の豆知識「${seed.name}」。\n${seed.fit}\n※${TIP_NOTE}`,
      hashtags: ['#豆知識', '#フリーランス', '#個人事業主', '#仕事術', name],
      cards: [
        { title: seed.name, items: seed.points },
        { title: '気をつけること', items: [seed.condition] },
      ],
      manga: [
        { lines: [{ speaker: 'guest', face: 'worried', text: `【${seed.name}】、みんなどうしてるんだろう？` }, { speaker: 'host', face: 'happy', text: 'ちょっとした工夫があるよ！' }] },
        { lines: [{ speaker: 'host', face: 'normal', text: seed.points[0] }, { speaker: 'guest', face: 'surprised', text: 'なるほど！' }] },
        { lines: [{ speaker: 'host', face: 'normal', text: seed.points[1] }, { speaker: 'host', face: 'happy', text: seed.points[2] }] },
        { lines: [{ speaker: 'host', face: 'thinking', text: seed.condition }, { speaker: 'guest', face: 'happy', text: 'さっそく試してみる！' }] },
      ],
    });
  const plain = noLoss(seed);
  const tags = plain && SERIES_ID === 'main' ? ['#公的制度', '#くらし', `#${seed.category.replace(/・/g, '')}`, name, '#知っておきたい'] : plain ? ['#フリーランス', '#個人事業主', `#${seed.category.replace(/・/g, '')}`, name, '#働き方'] : ['#知らなきゃ損', '#公的制度', `#${seed.category}`, `#${seed.name.replace(/[（）()・\s]/g, '')}`, '#生活防衛'];
  return JSON.stringify({
    hook: seed.hook || `知らないと損！${seed.name}`,
    points: seed.points,
    condition: seed.condition,
    cta: '保存して見返してね',
    title: `${plain ? '' : '【知らなきゃ損】'}${seed.name}をざっくり解説`,
    description: `${seed.name}のポイントをざっくり解説。\n対象: ${seed.audience}\n詳細: ${seed.url}\n※${disclaimerOf(seed)}（出典: ${seed.sourceName}）`,
    hashtags: tags,
    cards: [
      { title: `${seed.name}のポイント`, items: seed.points },
      { title: plain ? '気をつけること' : '条件・手続き', items: [seed.condition, '最新情報は【公式HP】で確認'] },
    ],
    manga: [
      { lines: [{ speaker: 'guest', face: 'worried', text: `ねえ、【${seed.name}】って知ってる？` }, { speaker: 'host', face: 'happy', text: plain ? '大事なところを、一緒に見よう！' : '知らないと損する制度だよ！' }] },
      { lines: [{ speaker: 'host', face: 'normal', text: seed.points[0] }, { speaker: 'guest', face: 'surprised', text: 'えっ、そうなの！？' }] },
      { lines: [{ speaker: 'host', face: 'normal', text: seed.points[1] }, { speaker: 'host', face: 'happy', text: seed.points[2] }] },
      { lines: [{ speaker: 'host', face: 'thinking', text: seed.condition }, { speaker: 'guest', face: 'happy', text: '公式HPで確認してみる！' }] },
    ],
  });
}

// 全角数字→半角、カンマ除去、漢数字の万/千を簡易展開して数値を抽出
export function numbers(text) {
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
  if (!Array.isArray(script.cards) || script.cards.length < 1 || script.cards.length > 5) errs.push('cardsが1〜5枚でない');
  else for (const c of script.cards) if (typeof c?.title !== 'string' || !Array.isArray(c.items) || c.items.length < 1 || c.items.length > 4) errs.push('cardの形式不正');
  if (!Array.isArray(script.manga) || script.manga.length !== 4) errs.push('mangaが4コマでない');
  else
    for (const m of script.manga) {
      if (!Array.isArray(m?.lines) || m.lines.length < 1 || m.lines.length > 2) { errs.push('コマのセリフ数不正'); continue; }
      for (const l of m.lines) {
        if (!['guest', 'host'].includes(l.speaker)) l.speaker = 'host';
        if (!FACES.includes(l.face)) l.face = 'normal';
        if (typeof l.text !== 'string' || !l.text) errs.push('セリフが空');
        else if (toSpeech(l.text).length > 40) errs.push(`セリフが長い: ${l.text}`);
      }
    }
  if (errs.length) return errs;

  const spoken = buildSegments(script, seed).map((x) => x.speech).join('');
  if (spoken.length < SPEECH_MIN || spoken.length > SPEECH_MAX) errs.push(`読み上げ文字数${spoken.length}が範囲外(${SPEECH_MIN}-${SPEECH_MAX})`);

  // 事実チェック: 台本中の数字は公式情報（facts/hook/points/condition）に存在するものだけ許可
  const allowed = numbers([seed.facts, seed.hook, ...(seed.points || []), seed.condition, seed.merit, seed.demerit, seed.fit].filter(Boolean).join(' '));
  for (const n of ['1', '2', '3', '30', '45']) allowed.add(n); // 「3つ」「1か所」等の一般的な数
  const used = numbers(
    [script.hook, ...script.points, script.condition, script.title, ...script.cards.flatMap((c) => [c.title, ...c.items]), ...script.manga.flatMap((m) => m.lines.map((l) => l.text))].join(' '),
  );
  const bad = [...used].filter((n) => !allowed.has(n));
  if (bad.length) errs.push(`公式情報にない数字: ${bad.join(', ')}`);

  // 言葉のチェック: 豆知識は公的な情報と誤解させない。損得の話ではない題材は「知らなきゃ損」を使わない
  const banned = seed.tip ? /公式|制度|知らな(きゃ|いと)損|損する/ : seed.plain ? /知らな(きゃ|いと)損|損する/ : null;
  if (banned) {
    script.hashtags = script.hashtags.filter((h) => !banned.test(h));
    const all = [script.hook, ...script.points, script.condition, script.cta, script.title, script.description, ...script.cards.flatMap((c) => [c.title, ...c.items]), ...script.manga.flatMap((m) => m.lines.map((l) => l.text))].map(toSpeech);
    const hit = all.find((t) => banned.test(t));
    if (hit) errs.push(`使わない言葉がある: ${hit}`);
  }

  // 新着: 時点と「予定／正式決定前」は、AI が書き忘れても投稿文に必ず入れる。未決定のものを決定と書いた原稿は捨てる
  if (seed.news) {
    if (seed.tentative) {
      const all = [script.hook, ...script.points, script.condition, script.title, script.description, ...script.cards.flatMap((c) => [c.title, ...c.items]), ...script.manga.flatMap((m) => m.lines.map((l) => l.text))].map(toSpeech);
      const hit = all.find((t) => /確定(?!申告)|(正式|本)?決定(し|済|しま|です|！)/.test(t));
      if (hit) errs.push(`未決定の内容を決定と書いている: ${hit}`);
    }
    if (!script.description.includes(newsNote(seed))) script.description += `\n${newsNote(seed)}`;
  }

  const disclaimer = disclaimerOf(seed);
  if (seed.tip) {
    if (!script.title.includes('豆知識')) script.title = `【豆知識】${script.title}`;
    if (!script.hashtags.includes('#豆知識')) script.hashtags.unshift('#豆知識');
    if (!script.description.includes(disclaimer)) script.description += `\n※${disclaimer}`;
    return errs;
  }
  if (!script.description.includes(disclaimer)) script.description += `\n※${disclaimer}（出典: ${seed.sourceName}）`;
  if (!script.description.includes(seed.url)) script.description = script.description.replace(`※${disclaimer}`, `詳細: ${seed.url}\n※${disclaimer}`);
  // AI が注意書きの「※」を省くと上の差し込みが効かないので、フリーランス版は末尾に足す
  if (SERIES_ID === 'freelance' && !script.description.includes(seed.url)) script.description += `\n詳細: ${seed.url}`;
  return errs;
}

function parse(text) {
  try {
    return JSON.parse(text.replace(/^```(json)?|```$/gm, '').trim());
  } catch {
    return null;
  }
}

export async function generateScript(seed, { providers, previous } = {}) {
  const prompt = buildPrompt(seed, previous);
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
