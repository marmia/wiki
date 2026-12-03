/* このページの図。作り直し：node assets/sketch/build.mjs _samples/ai/sample-slides/figures.mjs */
import { sketch } from '../../../assets/sketch/sketch.mjs';

const loop = (w, h, { cx, cy, rx, ry, nw, nh, size }) => {
  const s = sketch(w, h, { seed: 41 });
  const nodes = [['集める', 'yellow', cx, cy - ry], ['仕分ける', 'coral', cx + rx, cy], ['選ぶ', 'mint', cx, cy + ry], ['残す', 'yellow', cx - rx, cy]];
  nodes.forEach(([label, color, x, y]) => s.ellipse(x, y, nw, nh, { color, label, size }));
  const gx = nw / 2 + 4, gy = nh / 2 + 6;
  s.arrow(cx + gx, cy - ry + 8, cx + rx, cy - gy, { bend: 22 });
  s.arrow(cx + rx, cy + gy, cx + gx, cy + ry - 8, { bend: 22 });
  s.arrow(cx - gx, cy + ry - 8, cx - rx, cy + gy, { bend: 22 });
  s.arrow(cx - rx, cy - gy, cx - gx, cy - ry + 8, { bend: 22 });
  s.marker(cx - 46, cy + 22, 92, 14, 'mint');
  s.text(cx, cy - 18, '毎朝', { size, bold: true });
  s.text(cx, cy + 18, '5分', { size: size + 6, bold: true });
  return s;
};

const sortRows = (w, h, { ys, rh, ix, bx, bw, size }) => {
  const s = sketch(w, h, { seed: 23 });
  const [a, b, c] = ys.map((y) => y + rh / 2);
  s.ellipse(ix, a, 70, 70, { color: 'mint' }).check(ix, a, 1);
  s.clock(ix, b, 35);
  s.ellipse(ix, c, 70, 70, { color: 'coral', label: '？', size: 36 });
  s.box(bx, ys[0], bw, rh, { color: 'mint', label: '終わった', size });
  s.box(bx, ys[1], bw, rh, { color: 'yellow', label: '持ち越し', size });
  s.box(bx, ys[2], bw, rh, { color: 'coral', label: 'わからない', size, dashed: true });
  return s;
};

export default {
  hero: {
    title: '朝、今日は何から始めるかを考えている人',
    wide: () => sketch(360, 400, { seed: 5 })
      .sun(300, 66, 28)
      .bubble(14, 36, 222, 124, [150, 200], { color: 'yellow', label: '今日は\n何から？', size: 34 })
      .person(165, 232, 1.15, { mood: 'think' })
      .line(60, 386, 300, 390)
      .paper(262, 296, 62, 80, { color: 'mint' }),
    tall: () => sketch(360, 270, { seed: 5 })
      .bubble(8, 54, 206, 112, [236, 128], { color: 'yellow', label: '今日は\n何から？', size: 31 })
      .sun(306, 46, 20)
      .person(280, 118, 1, { mood: 'think' })
      .line(60, 256, 340, 258),
  },
  flow: {
    title: '昨日の記録をエージェントが3つに仕分け、人が今日の3つを選ぶ流れ',
    wide: () => sketch(900, 340, { seed: 11 })
      .paper(26, 84, 118, 150)
      .text(86, 278, '昨日の記録', { bold: true })
      .arrow(162, 164, 238, 160, { bend: 12 })
      .text(198, 122, '渡す', { size: 26 })
      .robot(322, 172, 1.15)
      .marker(262, 280, 122, 16, 'coral')
      .text(322, 278, '仕分ける', { bold: true })
      .arrow(400, 150, 466, 80, { bend: 14 })
      .arrow(402, 172, 466, 172)
      .arrow(400, 196, 466, 264, { bend: -14 })
      .box(482, 40, 206, 74, { color: 'mint', label: '終わった' })
      .box(482, 136, 206, 74, { color: 'yellow', label: '持ち越し' })
      .box(482, 232, 206, 74, { color: 'coral', label: 'わからない', dashed: true })
      .arrow(706, 172, 758, 170)
      .person(822, 112, 1.05, { arm: 'up' })
      .burst(822, 112, 42, [-130, -90, -50])
      .marker(766, 286, 114, 16, 'yellow')
      .text(822, 284, '3つ選ぶ', { bold: true }),
    tall: () => sketch(360, 500, { seed: 11 })
      .paper(60, 8, 84, 106)
      .text(172, 62, '昨日の記録', { anchor: 'start', bold: true })
      .arrow(102, 124, 102, 150)
      .robot(102, 228, 1)
      .marker(168, 236, 124, 16, 'coral')
      .text(172, 230, '仕分ける', { anchor: 'start', bold: true })
      .arrow(78, 278, 56, 318)
      .arrow(124, 278, 176, 318)
      .arrow(160, 262, 296, 316, { bend: 18 })
      .box(4, 328, 108, 64, { color: 'mint', label: '終わった', size: 23 })
      .box(124, 328, 108, 64, { color: 'yellow', label: '持ち越し', size: 23 })
      .box(244, 328, 110, 64, { color: 'coral', label: 'わからない', size: 20, dashed: true })
      .arrow(180, 402, 180, 428)
      .box(80, 438, 200, 56, { color: 'yellow', label: '人が3つ選ぶ', size: 26 }),
  },
  sort: {
    title: '仕分けは、終わった・持ち越し・わからない の3つ',
    wide: () => sortRows(420, 390, { ys: [16, 148, 280], rh: 90, ix: 56, bx: 124, bw: 280, size: 34 }),
    tall: () => sortRows(360, 300, { ys: [8, 108, 208], rh: 80, ix: 52, bx: 112, bw: 236, size: 30 }),
  },
  loop: {
    title: '集める、仕分ける、選ぶ、残すを毎朝くり返す',
    wide: () => loop(440, 400, { cx: 220, cy: 200, rx: 138, ry: 146, nw: 150, nh: 84, size: 30 }),
    tall: () => loop(360, 300, { cx: 180, cy: 150, rx: 110, ry: 108, nw: 128, nh: 68, size: 25 }),
  },
};
