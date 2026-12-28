// Share card: a 1080 x 1350 PNG in the current theme (C5): brand, title, the two Vexilla banners with
// the board between them, the score and the deep link.
import { counts, square, type Board, type Color } from "./position";
import { bannerCount, bannerNameSize, kindsOf, pieceCount, signature } from "./army";
import { armyValue, fmtPts, stripeValue } from "./values";
import type { Score } from "./sim";
import { themeColor } from "./theme";
import { pieceUrl } from "./pieces";

const W = 1080;
const H = 1350;
const DISPLAY = "Cinzel, Georgia, serif";
const ITALIC = "'Cormorant Garamond', Georgia, serif";
const UI = "'Inter Variable', Inter, system-ui, sans-serif";

const images = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (src: string) => {
  if (!images.has(src)) {
    images.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      }),
    );
  }
  return images.get(src)!;
};

export type CardInput = {
  title: string;
  board: Board;
  nameA: string;
  nameB: string;
  score?: Score;
  games?: number;
  link: string;
};

function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight: number, family: string) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxWidth && s > 18);
}

const B = "/banners/";

/** A CSS colour token resolved to rgb() (custom properties may hold var() or color-mix(), which canvas can't read). */
function resolved(token: string) {
  const el = document.createElement("span");
  el.style.color = `var(${token})`;
  document.body.appendChild(el);
  const c = getComputedStyle(el).color;
  el.remove();
  return c || themeColor("--text");
}
const GEORGIA = "Georgia, 'Times New Roman', serif";

/** Lines of `text` that fit `max` px at the current font (words broken only when a word alone is too long). */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= max || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * One "Vexilla" banner, drawn like src/components/Vexillum.tsx: art, tinted cloth, emblem, name,
 * rows, stripe and points. w = banner width (180 mockup units), height = w × 300 / 180.
 */
async function vexillum(ctx: CanvasRenderingContext2D, b: Board, side: Color, name: string, budget: number, x: number, y: number, w: number, lit: boolean) {
  const u = w / 180;
  const h = 300 * u;
  const i = side === "w" ? 0 : 1;
  const [art, shade, glow, seal] = await Promise.all([loadImage(`${B}art-${i}.webp`), loadImage(`${B}shade-${i}.webp`), loadImage(`${B}glow-${i}.webp`), loadImage(`${B}seal.webp`)]);
  if (lit) ctx.drawImage(glow, x - 38 * u, y - 18 * u, 256 * u, 352 * u);
  ctx.drawImage(art, x, y, w, h);
  // cloth colour token through the grey shading map (hard-light), cut to the cloth's coverage
  const off = document.createElement("canvas");
  off.width = Math.round(w);
  off.height = Math.round(h);
  const o = off.getContext("2d")!;
  o.fillStyle = resolved(side === "w" ? "--cloth-a" : "--cloth-b");
  o.fillRect(0, 0, off.width, off.height);
  o.globalCompositeOperation = "hard-light";
  o.drawImage(shade, 0, 0, off.width, off.height);
  o.globalCompositeOperation = "destination-in";
  o.drawImage(shade, 0, 0, off.width, off.height);
  ctx.drawImage(off, x, y);

  const c = counts(b, side);
  const kinds = kindsOf(c);
  const multi = kinds.length > 1;
  const dense = kinds.length >= 4;
  const bx = x + 0.14 * w;
  const bw = 0.72 * w;
  const top = y + 0.223 * h;
  const bh = (1 - 0.223 - 0.134) * h;
  const gap = 3 * u;
  const nameSize = bannerNameSize(name, multi) * u;
  ctx.font = `700 ${nameSize}px ${GEORGIA}`;
  const lines = wrap(ctx, name, 122 * u);
  const count = bannerCount(c, name);
  const rowH = (dense ? 14.3 : 17.2) * u;
  const parts = [4 * u + lines.length * nameSize * 1.08, count ? 12 * 1.2 * u - 3 * u : 0, multi ? kinds.length * rowH + 1.4 * u : 0, 10 * u, 18 * 1.1 * u, multi ? 0 : 6 * u].filter((v) => v > 0);
  const fixed = parts.reduce((t, v) => t + v, 0) + gap * parts.length;
  const eh = Math.max(34 * u, Math.min(98 * u, bh - fixed));
  let cy = top + Math.max(0, (bh - fixed - eh) / 2);
  // emblem (piece + laurel), contain-fit
  const sig = signature(b, side);
  const em = await loadImage(`${B}${sig === "K" ? "laurel" : `emblem-${sig}`}.webp`);
  const ew = Math.min(bw, (eh * 132) / 104);
  ctx.drawImage(em, x + w / 2 - ew / 2, cy + eh / 2 - (ew * 104) / 132 / 2, ew, (ew * 104) / 132);
  if (sig === "K") {
    ctx.font = `${58 * u}px "Apple Symbols", "Segoe UI Symbol", serif`;
    ctx.fillStyle = "#f5cd73";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♚\uFE0E", x + w / 2, cy + eh / 2);
  }
  cy += eh + gap + 4 * u;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 ${nameSize}px ${GEORGIA}`;
  for (const line of lines) {
    cy += nameSize * 1.08;
    ctx.fillStyle = "#260812";
    ctx.fillText(line, x + w / 2, cy - nameSize * 0.22 + 1.4 * u);
    ctx.fillStyle = "#fff3cd";
    ctx.fillText(line, x + w / 2, cy - nameSize * 0.22);
  }
  cy += gap;
  if (count) {
    ctx.font = `600 ${12 * u}px ${UI}`;
    ctx.fillStyle = "#ffdf9a";
    cy += 12 * 1.2 * u - 3 * u;
    ctx.fillText(count, x + w / 2, cy - 3 * u);
    cy += gap;
  }
  if (multi) {
    const fs = (dense ? 11 : 12) * u;
    ctx.font = `600 ${fs}px ${UI}`;
    ctx.textAlign = "left";
    for (const k of kinds) {
      ctx.fillStyle = "rgba(10, 2, 6, 0.22)";
      ctx.fillRect(bx, cy, bw, rowH);
      ctx.fillStyle = "rgba(243, 199, 118, 0.55)";
      ctx.fillRect(bx, cy + rowH - 0.7 * u, bw, 0.7 * u);
      const mini = await loadImage(`${B}mini-${k}.webp`);
      ctx.drawImage(mini, bx + 8 * u, cy + rowH / 2 - 6 * u, 11 * u, 12 * u);
      ctx.fillStyle = "#fff3cd";
      ctx.fillText(pieceCount(k, c[k]), bx + 24 * u, cy + rowH / 2 + fs * 0.36);
      cy += rowH;
    }
    cy += 1.4 * u + gap;
    ctx.textAlign = "center";
  }
  // stripe: one gold segment per piece type, width = points / budget
  const sx = x + w / 2 - 42 * u;
  cy += 2 * u;
  ctx.fillStyle = "#e8af54";
  ctx.fillRect(sx - 0.6 * u, cy - 0.6 * u, 84 * u + 1.2 * u, 8 * u + 1.2 * u);
  ctx.fillStyle = "#240a0c";
  ctx.fillRect(sx, cy, 84 * u, 8 * u);
  let segX = sx + u;
  const GOLD = [
    ["#fffbce", "#ffdf86", "#b76b1c", "#ffeb95"],
    ["#ffe7a6", "#f1b244", "#924510", "#f8c662"],
    ["#ffd9a0", "#d58a39", "#6a2a0c", "#e8a15c"],
  ];
  kinds.forEach((k, n) => {
    const sw = Math.max(2 * u, Math.min(1, stripeValue(k, c[k]) / Math.max(budget, 1e-9)) * 82 * u);
    const g = ctx.createLinearGradient(0, cy + u, 0, cy + 7 * u);
    GOLD[n % 3].forEach((col, j) => g.addColorStop([0, 0.35, 0.7, 1][j], col));
    ctx.fillStyle = g;
    ctx.fillRect(segX, cy + u, Math.min(sw, sx + 83 * u - segX), 6 * u);
    segX += sw;
  });
  cy += 8 * u + gap;
  // points
  cy += 18 * 1.1 * u;
  ctx.font = `700 ${18 * u}px ${GEORGIA}`;
  ctx.fillStyle = "#260812";
  const label = `${fmtPts(armyValue(b, side))} pts`;
  ctx.fillText(label, x + w / 2, cy - 4 * u + 1.2 * u);
  const pg = ctx.createLinearGradient(0, cy - 18 * u, 0, cy);
  pg.addColorStop(0, "#ffffde");
  pg.addColorStop(0.5, "#ffe2a1");
  pg.addColorStop(1, "#eeb762");
  ctx.fillStyle = pg;
  ctx.fillText(label, x + w / 2, cy - 4 * u);
  if (lit) ctx.drawImage(seal, x + 0.3889 * w, y + 0.8567 * h, 0.2222 * w, 0.1333 * h);
}

export async function renderCard(input: CardInput): Promise<HTMLCanvasElement> {
  await Promise.all([document.fonts.load(`900 60px Cinzel`), document.fonts.load(`italic 600 40px "Cormorant Garamond"`), document.fonts.load(`700 30px "Inter Variable"`)]).catch(() => undefined);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const text = themeColor("--text");
  const muted = themeColor("--muted");
  const accent = themeColor("--accent");
  const accentText = themeColor("--accent-text");

  ctx.fillStyle = themeColor("--bg");
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Brand mark (top right): the Scutum shield.
  const mark = await loadImage("/brand/scutum.svg");
  ctx.drawImage(mark, W - 230, 52, 160, 184);

  ctx.textAlign = "left";
  ctx.fillStyle = muted;
  ctx.font = `500 28px ${UI}`;
  ctx.fillText("Decide in 3", 72, 98);
  ctx.fillStyle = text;
  ctx.font = `900 64px ${DISPLAY}`;
  ctx.fillText("LEGIO", 72, 168);
  ctx.fillStyle = accentText;
  ctx.fillText("CHESS", 72, 232);
  ctx.fillStyle = text;
  fit(ctx, input.title.toUpperCase(), W - 300, 42, 700, DISPLAY);
  ctx.fillText(input.title.toUpperCase(), 72, 300);

  // Two banners with the board between them (A left, B right); the winner's banner lit
  const budget = Math.max(1, armyValue(input.board, "w"), armyValue(input.board, "b"));
  const winner = input.score && input.games ? (input.score.a === input.score.b ? null : input.score.a > input.score.b ? "A" : "B") : null;
  const vw = 330;
  const vy = 340;
  await vexillum(ctx, input.board, "w", input.nameA, budget, 56, vy, vw, winner === "A");
  await vexillum(ctx, input.board, "b", input.nameB, budget, W - 56 - vw, vy, vw, winner === "B");
  const size = 248;
  const x0 = (W - size) / 2;
  const y0 = vy + 300;
  const cell = size / 8;
  ctx.fillStyle = themeColor("--frame");
  ctx.fillRect(x0 - 6, y0 - 6, size + 12, size + 12);
  for (let rank = 7; rank >= 0; rank--) {
    for (let file = 0; file < 8; file++) {
      const x = x0 + file * cell;
      const y = y0 + (7 - rank) * cell;
      ctx.fillStyle = (file + rank) % 2 === 0 ? themeColor("--board-dark") : themeColor("--board-light");
      ctx.fillRect(x, y, cell, cell);
      const p = input.board[square(file, rank)];
      if (p) ctx.drawImage(await loadImage(pieceUrl(p)), x + 1, y + 1, cell - 2, cell - 2);
    }
  }
  // the image is 84/54 larger than the medallion (room for its soft shadow); same 108 px medallion, same centre.
  // A result card shows the medallion's result face (E, static): the winner's enamel, or the split face for a draw.
  const sc = input.score && input.games ? input.score : null;
  if (sc) {
    const face = sc.a === sc.b ? "draw" : sc.a > sc.b ? "red" : "blue";
    for (const n of ["shadow", "halo", face, "ring", "light"]) ctx.drawImage(await loadImage(`/vs/${n}.webp`), W / 2 - 84, y0 - 180, 168, 168);
  } else ctx.drawImage(await loadImage(`${B}vs.webp`), W / 2 - 84, y0 - 180, 168, 168);

  // Score
  const yScore = 1080;
  ctx.textAlign = "left";
  if (input.score && input.games) {
    const { a, b, draws } = input.score;
    const winner = a === b ? null : a > b ? input.nameA : input.nameB;
    ctx.fillStyle = accentText;
    fit(ctx, (winner ? `${winner} ${/s$/i.test(winner) ? "win" : "wins"}` : "Dead even").toUpperCase(), W - 144, 44, 900, DISPLAY);
    ctx.fillText((winner ? `${winner} ${/s$/i.test(winner) ? "win" : "wins"}` : "Dead even").toUpperCase(), 72, yScore - 40);
    ctx.fillStyle = text;
    // the score in the army colours: side A red, side B blue (--ink-a / --ink-b)
    ctx.font = `900 120px ${DISPLAY}`;
    let sx = 66;
    for (const [t, col] of [[`${a}`, resolved("--ink-a")], [" – ", text], [`${b}`, resolved("--ink-b")]] as const) {
      ctx.fillStyle = col;
      ctx.fillText(t, sx, yScore + 80);
      sx += ctx.measureText(t).width;
    }
    ctx.fillStyle = text;
    ctx.font = `700 30px ${UI}`;
    // "● A 2 – 0 ● B": a red and a blue dot before the names
    let lx = 72;
    const dot = (side: "a" | "b") => {
      ctx.fillStyle = resolved(`--ink-${side}`);
      ctx.beginPath();
      ctx.arc(lx + 8, yScore + 122, 8, 0, Math.PI * 2);
      ctx.fill();
      lx += 24;
      ctx.fillStyle = text;
    };
    const say = (t: string) => {
      ctx.fillText(t, lx, yScore + 132);
      lx += ctx.measureText(t).width;
    };
    dot("a");
    say(`${input.nameA} ${a} – ${b} `);
    dot("b");
    say(`${input.nameB}${draws ? ` · ${draws} draw${draws === 1 ? "" : "s"}` : ""}`);
    ctx.fillStyle = muted;
    ctx.font = `500 26px ${UI}`;
    ctx.fillText(`${input.games} Stockfish games, colours swapped every game`, 72, yScore + 172);
  } else {
    ctx.fillStyle = text;
    ctx.font = `italic 600 64px ${ITALIC}`;
    ctx.fillText("Who wins? You decide.", 72, yScore + 40);
  }

  ctx.fillStyle = accentText;
  ctx.font = `600 26px ${UI}`;
  ctx.textAlign = "left";
  fit(ctx, `Try it yourself: ${input.link}`, W - 144, 26, 600, UI);
  ctx.fillText(`Try it yourself: ${input.link}`, 72, H - 64);
  return canvas;
}

export async function cardBlob(input: CardInput): Promise<Blob> {
  const canvas = await renderCard(input);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
