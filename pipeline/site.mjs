// GitHub Pages 用のまとめページを data/seeds.json から生成 → _site/index.html
// アフィリエイトリンクは data/affiliates.json（カテゴリ→リンク）に後から追加するだけで反映される。
import fs from 'node:fs';
import { p, readJson, DISCLAIMER, SERIES } from './lib.mjs';

const seeds = readJson(p('data/seeds.json'), []).filter((s) => s.verified); // 公式HPと照合済みのみ掲載
const aff = readJson(p('data/affiliates.json'), {});
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const emph = (s) => esc(s).replace(/【(.*?)】/g, '<mark>$1</mark>');
const cats = [...new Set(seeds.map((s) => s.category))];

const affBlock = (cat) => {
  const list = [...(aff[cat] || []), ...(aff['*'] || [])];
  if (!list.length) return '';
  return `<div class="aff"><span>PR</span> ${list.map((a) => `<a href="${esc(a.url)}" rel="sponsored noopener" target="_blank">${esc(a.label)}</a>`).join(' / ')}</div>`;
};

const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${SERIES}｜まとめ</title><meta name="description" content="給付金・控除・助成など、知らないと損する公的制度を一覧でまとめています。">
<style>
body{font-family:system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;margin:0;background:#f8fafc;color:#0f172a;line-height:1.7}
header{background:linear-gradient(160deg,#0f172a,#1e3a8a);color:#fff;padding:32px 20px}header h1{margin:0;font-size:1.5rem}
main{max-width:760px;margin:auto;padding:16px}nav{display:flex;flex-wrap:wrap;gap:4px 14px}nav a{color:#1e3a8a}
.card{background:#fff;border-radius:14px;padding:18px 20px;margin:16px 0;box-shadow:0 1px 4px #0001}
.card h3{margin:0 0 6px}.tag{font-size:.75rem;background:#facc15;border-radius:6px;padding:1px 8px;margin-left:6px}
mark{background:#fef08a}.aff{margin-top:10px;font-size:.9rem}.aff span{font-size:.7rem;border:1px solid #94a3b8;border-radius:4px;padding:0 4px;color:#64748b}
.note{font-size:.85rem;color:#475569;background:#fff7ed;border-left:4px solid #fb923c;padding:10px 14px}
footer{font-size:.8rem;color:#64748b;text-align:center;padding:24px}
</style></head><body>
<header><h1>${SERIES}</h1><p>ショート動画で紹介した制度の要点と公式リンクのまとめ</p></header>
<main>
<p class="note">※${DISCLAIMER}。本ページは公的機関の公開情報をもとに作成していますが、内容の正確性・最新性を保証するものではありません。</p>
<nav>${cats.map((c) => `<a href="#${esc(c)}">${esc(c)}</a>`).join('')}</nav>
${cats.map((c) => `<h2 id="${esc(c)}">${esc(c)}</h2>` + seeds.filter((s) => s.category === c).map((s) => `<section class="card" id="${esc(s.id)}">
<h3>${esc(s.name)}<span class="tag">${esc(s.audience)}</span></h3>
<ul>${s.points.map((x) => `<li>${emph(x)}</li>`).join('')}</ul>
<p><b>条件・手続き:</b> ${emph(s.condition)}</p>
<p>公式情報: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.sourceName)}</a></p>${affBlock(c)}</section>`).join('')).join('\n')}
</main><footer>音声: VOICEVOX:ずんだもん ／ 当ページはアフィリエイト広告（PR）を含む場合があります</footer></body></html>`;

fs.mkdirSync(p('_site'), { recursive: true });
fs.writeFileSync(p('_site/index.html'), html);
console.log(`_site/index.html を生成 (${seeds.length}制度)`);
