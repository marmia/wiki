/*
  使い方：node assets/sketch/build.mjs <ページのフォルダー>/figures.mjs
  figures.mjs の default export は { 名前: { title, wide: () => 図, tall: () => 図 } }。
  <名前>.svg（PC 用の横長）と <名前>-tall.svg（スマホ用の縦長）を同じフォルダーに書き出す。
  図で使う文字だけを手書き風フォント（Klee One）から抜き出して SVG に埋め込む。
*/
import { readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import subsetFont from 'subset-font';

const src = process.argv[2];
if (!src) { console.error('使い方：node assets/sketch/build.mjs <figures.mjs>'); process.exit(1); }

const fontDir = process.env.WIKI_FONT_DIR || join(homedir(), '.cache', 'wiki-fonts');
const load = async (name) => {
  try { return await readFile(join(fontDir, name)); } catch {
    console.error(`フォントがない：${join(fontDir, name)}\nassets/sketch/README.md の手順で取得する`);
    process.exit(1);
  }
};
const regular = await load('KleeOne-Regular.ttf');
const bold = await load('KleeOne-SemiBold.ttf');
const embed = async (font, text) => (await subsetFont(font, text, { targetFormat: 'woff2' })).toString('base64');

const path = resolve(src);
const figures = (await import(pathToFileURL(path).href)).default;
for (const [name, fig] of Object.entries(figures)) {
  for (const [layout, suffix] of [['wide', ''], ['tall', '-tall']]) {
    if (!fig[layout]) continue;
    const s = fig[layout]();
    const fonts = { regular: await embed(regular, s.chars()), bold: await embed(bold, s.chars()) };
    const file = join(dirname(path), `${name}${suffix}.svg`);
    const svg = s.toSVG(fonts, fig.title);
    await writeFile(file, svg);
    console.log(`${file}  ${(svg.length / 1024).toFixed(0)}KB`);
  }
}
