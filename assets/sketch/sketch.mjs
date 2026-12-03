/*
  グラレコ（グラフィックレコーディング）風の図の部品。rough.js で手書き風の線を引き、
  SVG にする。色はマーカー3色（黄・緑・珊瑚）と墨の線。ライトとダークは SVG の中で切り替わる。
  図の書き方は README.md、見本は _samples/ai/sample-slides/figures.mjs。
*/
import rough from 'roughjs';

/* 色。assets/wiki.css と合わせる */
const LIGHT = { ink: '#2f3a45', paper: '#ffffff', yellow: '#ffe27a', mint: '#a6e2cd', coral: '#ffb5a3', muted: '#6b737e' };
const DARK = { ink: '#e8ebee', paper: '#1c2025', yellow: '#6f5c14', mint: '#1f5c4a', coral: '#80392f', muted: '#a2abb6' };

const cssVars = (c) => Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';');
const col = (name) => `var(--${name})`;
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

export function sketch(width, height, { seed = 7 } = {}) {
  const gen = rough.generator();
  const out = [];
  let n = seed;
  let chars = '';

  /* 図を作り直しても同じ形になる乱数 */
  let state = seed * 9301 + 49297;
  const rand = () => { state = (state * 9301 + 49297) % 233280; return state / 233280; };
  const jit = (v) => (rand() - 0.5) * 2 * v;

  const opts = (o = {}) => ({ seed: ++n, roughness: 1.1, bowing: 1.2, stroke: col('ink'), strokeWidth: 3, ...o });
  const draw = (d) => {
    for (const p of gen.toPaths(d)) {
      const fill = p.fill && p.fill !== 'none' ? p.fill : 'none';
      out.push(`<path d="${p.d}" style="stroke:${p.stroke};stroke-width:${p.strokeWidth};fill:${fill}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  };
  /* マーカーの塗り：少しずれた、ゆがんだ形をべた塗りする */
  const blob = (points, color, dx = 5, dy = 4) => {
    const pts = points.map(([x, y]) => [x + dx + jit(3), y + dy + jit(3)]);
    out.push(`<path d="M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" style="fill:${col(color)}"/>`);
  };
  const rectPts = (x, y, w, h) => [[x, y], [x + w / 2, y - 1], [x + w, y], [x + w + 1, y + h / 2], [x + w, y + h], [x + w / 2, y + h + 1], [x, y + h], [x - 1, y + h / 2]];
  const ellipsePts = (cx, cy, rx, ry) => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

  const s = {
    /* 文字。改行は \n。y は1行目の中心 */
    text(x, y, str, { size = 28, bold = false, anchor = 'middle', color = 'ink', line = 1.35 } = {}) {
      String(str).split('\n').forEach((t, i) => {
        chars += t;
        out.push(`<text x="${x}" y="${y + i * size * line}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" style="fill:${col(color)}"${bold ? ' class="b"' : ''}>${esc(t)}</text>`);
      });
      return s;
    },
    /* 文字の下に引くマーカーの線 */
    marker(x, y, w, h = 16, color = 'yellow') {
      blob([[x, y], [x + w * 0.5, y - 3], [x + w, y + 1], [x + w - 4, y + h], [x + w * 0.45, y + h - 2], [x + 3, y + h + 2]], color, 0, 0);
      return s;
    },
    line(x1, y1, x2, y2, o) { draw(gen.line(x1, y1, x2, y2, opts(o))); return s; },
    box(x, y, w, h, { color, label, size = 28, bold = true, dashed = false } = {}) {
      if (color) blob(rectPts(x, y, w, h), color);
      draw(gen.rectangle(x, y, w, h, opts(dashed ? { strokeLineDash: [10, 9] } : {})));
      if (label) s.text(x + w / 2, y + h / 2 - ((label.split('\n').length - 1) * size * 1.35) / 2, label, { size, bold });
      return s;
    },
    ellipse(cx, cy, w, h, { color, label, size = 28 } = {}) {
      if (color) blob(ellipsePts(cx, cy, w / 2, h / 2), color);
      draw(gen.ellipse(cx, cy, w, h, opts()));
      if (label) s.text(cx, cy - ((label.split('\n').length - 1) * size * 1.35) / 2, label, { size, bold: true });
      return s;
    },
    /* 角の折れた紙 */
    paper(x, y, w, h, { color = 'yellow', lines = 3 } = {}) {
      const f = Math.min(w, h) * 0.22;
      const pts = [[x, y], [x + w - f, y], [x + w, y + f], [x + w, y + h], [x, y + h]];
      blob(pts, color);
      draw(gen.polygon(pts, opts()));
      draw(gen.linearPath([[x + w - f, y], [x + w - f, y + f], [x + w, y + f]], opts({ strokeWidth: 2 })));
      for (let i = 0; i < lines; i++) {
        const ly = y + h * (0.38 + i * 0.2);
        draw(gen.line(x + w * 0.16, ly, x + w * (i === lines - 1 ? 0.6 : 0.82), ly, opts({ strokeWidth: 2 })));
      }
      return s;
    },
    /* 吹き出し。tail は先端の [x, y] */
    bubble(x, y, w, h, tail, { color = 'paper', label, size = 28 } = {}) {
      const [tx, ty] = tail;
      const r = 26;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      let side;
      if (ty > y + h) side = 'bottom'; else if (ty < y) side = 'top'; else side = tx < x ? 'left' : 'right';
      const bx = clamp(tx, x + r + 18, x + w - r - 18);
      const by = clamp(ty, y + r + 12, y + h - r - 12);
      const t = (name) => (side === name ? ({ top: `L${bx - 14} ${y}L${tx} ${ty}L${bx + 14} ${y}`, right: `L${x + w} ${by - 12}L${tx} ${ty}L${x + w} ${by + 12}`, bottom: `L${bx + 14} ${y + h}L${tx} ${ty}L${bx - 14} ${y + h}`, left: `L${x} ${by + 12}L${tx} ${ty}L${x} ${by - 12}` }[name]) : '');
      const d = `M${x + r} ${y}${t('top')}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}${t('right')}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}${t('bottom')}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}${t('left')}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;
      if (color !== 'paper') out.push(`<path d="${d}" transform="translate(5 4)" style="fill:${col(color)}"/>`);
      else out.push(`<path d="${d}" style="fill:${col('paper')}"/>`);
      draw(gen.path(d, opts({ roughness: 0.8 })));
      if (label) s.text(x + w / 2, y + h / 2 - ((label.split('\n').length - 1) * size * 1.35) / 2, label, { size, bold: true });
      return s;
    },
    /* 棒人間。(x, y) は頭の中心。mood: smile | think | flat */
    person(x, y, k = 1, { color = 'mint', mood = 'smile', arm = 'down' } = {}) {
      blob([[x - 24 * k, y + 34 * k], [x + 24 * k, y + 34 * k], [x + 32 * k, y + 96 * k], [x - 32 * k, y + 96 * k]], color);
      draw(gen.circle(x, y, 56 * k, opts()));
      draw(gen.polygon([[x - 20 * k, y + 32 * k], [x + 20 * k, y + 32 * k], [x + 30 * k, y + 94 * k], [x - 30 * k, y + 94 * k]], opts()));
      draw(gen.line(x - 14 * k, y + 94 * k, x - 20 * k, y + 132 * k, opts()));
      draw(gen.line(x + 14 * k, y + 94 * k, x + 20 * k, y + 132 * k, opts()));
      draw(gen.line(x - 22 * k, y + 44 * k, x - 48 * k, y + 76 * k, opts()));
      if (arm === 'up') draw(gen.line(x + 22 * k, y + 44 * k, x + 54 * k, y + 14 * k, opts()));
      else draw(gen.line(x + 22 * k, y + 44 * k, x + 48 * k, y + 76 * k, opts()));
      const dot = (dx) => out.push(`<circle cx="${x + dx * k}" cy="${y - 5 * k}" r="${3 * k}" style="fill:${col('ink')}"/>`);
      dot(-9); dot(9);
      const mouth = { smile: `M${x - 10 * k} ${y + 8 * k}Q${x} ${y + 18 * k} ${x + 10 * k} ${y + 8 * k}`, flat: `M${x - 8 * k} ${y + 11 * k}L${x + 8 * k} ${y + 11 * k}`, think: `M${x - 8 * k} ${y + 13 * k}Q${x} ${y + 7 * k} ${x + 8 * k} ${y + 11 * k}` }[mood];
      draw(gen.path(mouth, opts({ strokeWidth: 2.4, roughness: 0.4 })));
      return s;
    },
    /* エージェント（四角い顔のロボット）。(x, y) は顔の中心 */
    robot(x, y, k = 1, { color = 'coral' } = {}) {
      blob(rectPts(x - 46 * k, y - 36 * k, 92 * k, 72 * k), color);
      draw(gen.rectangle(x - 46 * k, y - 36 * k, 92 * k, 72 * k, opts()));
      draw(gen.line(x, y - 36 * k, x, y - 56 * k, opts()));
      draw(gen.circle(x, y - 62 * k, 13 * k, opts()));
      draw(gen.circle(x - 18 * k, y - 6 * k, 17 * k, opts({ strokeWidth: 2.4 })));
      draw(gen.circle(x + 18 * k, y - 6 * k, 17 * k, opts({ strokeWidth: 2.4 })));
      draw(gen.line(x - 18 * k, y + 19 * k, x + 18 * k, y + 19 * k, opts({ strokeWidth: 2.4 })));
      draw(gen.line(x - 46 * k, y - 6 * k, x - 58 * k, y - 6 * k, opts()));
      draw(gen.line(x + 46 * k, y - 6 * k, x + 58 * k, y - 6 * k, opts()));
      return s;
    },
    /* 矢印。bend を付けると弓なりになる（正で進行方向の左へ） */
    arrow(x1, y1, x2, y2, { bend = 0, color = 'ink', width = 3.5 } = {}) {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const cx = (x1 + x2) / 2 + ((y2 - y1) / len) * bend;
      const cy = (y1 + y2) / 2 - ((x2 - x1) / len) * bend;
      const o = { stroke: col(color), strokeWidth: width, roughness: 0.8 };
      draw(gen.path(`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, opts(o)));
      const a = Math.atan2(y2 - cy, x2 - cx);
      for (const d of [2.6, -2.6]) draw(gen.line(x2, y2, x2 + Math.cos(a + d) * 17, y2 + Math.sin(a + d) * 17, opts(o)));
      return s;
    },
    sun(x, y, r) {
      blob(ellipsePts(x, y, r, r), 'yellow', 4, 3);
      draw(gen.circle(x, y, r * 2, opts()));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        draw(gen.line(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9), x + Math.cos(a) * (r + 25), y + Math.sin(a) * (r + 25), opts()));
      }
      return s;
    },
    clock(x, y, r, { color = 'yellow' } = {}) {
      blob(ellipsePts(x, y, r, r), color);
      draw(gen.circle(x, y, r * 2, opts()));
      draw(gen.linearPath([[x, y - r * 0.62], [x, y], [x + r * 0.45, y + r * 0.2]], opts()));
      return s;
    },
    check(x, y, k = 1) { draw(gen.linearPath([[x - 18 * k, y], [x - 5 * k, y + 15 * k], [x + 22 * k, y - 18 * k]], opts({ strokeWidth: 5 * k }))); return s; },
    /* 注目の線（放射状の短い線） */
    burst(x, y, r, angles = [-150, -115, -65, -30]) {
      for (const deg of angles) {
        const a = (deg * Math.PI) / 180;
        draw(gen.line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 20), y + Math.sin(a) * (r + 20), opts()));
      }
      return s;
    },

    chars: () => chars,
    /* fonts: { regular, bold } は subset 済みの woff2（base64） */
    toSVG(fonts, title) {
      const face = fonts ? `@font-face{font-family:wikihand;src:url(data:font/woff2;base64,${fonts.regular}) format("woff2")}@font-face{font-family:wikihand;font-weight:700;src:url(data:font/woff2;base64,${fonts.bold}) format("woff2")}` : '';
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
<title>${esc(title || '')}</title>
<style>${face}svg{${cssVars(LIGHT)}}@media (prefers-color-scheme:dark){svg{${cssVars(DARK)}}}text{font-family:wikihand,"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:400}text.b{font-weight:700}</style>
${out.join('\n')}
</svg>
`;
    },
  };
  return s;
}
