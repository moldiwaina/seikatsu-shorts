// Remotion を Node API で使い、1回のバンドルで 動画・画像・紙芝居・漫画 をまとめて書き出す
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { p } from './lib.mjs';

export async function renderAll({ outDir, video, cards, slides, manga }) {
  const t0 = Date.now();
  const serveUrl = await bundle({ entryPoint: p('src/index.ts'), publicDir: p('public') });
  const files = { video: null, cards: [], kamishibai: [], manga: [] };

  const still = async (id, inputProps, file) => {
    const composition = await selectComposition({ serveUrl, id, inputProps });
    await renderStill({ composition, serveUrl, inputProps, output: file, imageFormat: 'jpeg', jpegQuality: 90 });
    return file;
  };

  if (cards) {
    fs.mkdirSync(path.join(outDir, 'images'), { recursive: true });
    for (const [i, c] of cards.entries()) files.cards.push(await still('Card', c, path.join(outDir, 'images', `${String(i + 1).padStart(2, '0')}.jpg`)));
  }
  if (slides) {
    fs.mkdirSync(path.join(outDir, 'kamishibai'), { recursive: true });
    for (const [i, s] of slides.entries()) files.kamishibai.push(await still('Slide', s, path.join(outDir, 'kamishibai', `${String(i + 1).padStart(2, '0')}.jpg`)));
  }
  if (manga) files.manga.push(await still('Manga', manga, path.join(outDir, 'manga.jpg')));

  if (video) {
    const composition = await selectComposition({ serveUrl, id: 'Short', inputProps: video });
    const out = path.join(outDir, 'short.mp4');
    let last = -1;
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      crf: 26, // Discordの無料添付上限(10MB)に収める
      imageFormat: 'jpeg',
      inputProps: video,
      outputLocation: out,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 10) * 10;
        if (pct !== last) console.log(`  動画レンダリング ${(last = pct)}%`);
      },
    });
    files.video = out;
  }
  console.log(`🖼  書き出し完了 (${((Date.now() - t0) / 1000).toFixed(0)}秒): 画像${files.cards.length}枚 / 紙芝居${files.kamishibai.length}枚 / 漫画${files.manga.length}枚${files.video ? ' / 動画1本' : ''}`);
  return files;
}
