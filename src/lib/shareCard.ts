// Share card: a 1080 x 1350 PNG in the current theme (C5): banner logo, title, board,
// both army flags with points, the score and the deep link.
import { counts, POINTS, square, type Board, type Color, type Kind } from "./position";
import type { Score } from "./sim";
import { themeColor } from "./theme";
import { pieceUrl } from "./pieces";

const W = 1080;
const H = 1350;
const DISPLAY = "Cinzel, Georgia, serif";
const ITALIC = "'Cormorant Garamond', Georgia, serif";
const UI = "'Inter Variable', Inter, system-ui, sans-serif";
const ORDER: Kind[] = ["Q", "R", "B", "N", "P"];
const TONE: Record<Kind, string> = { K: "queen", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };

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

const pts = (b: Board, side: Color) => {
  const c = counts(b, side);
  return ORDER.reduce((s, k) => s + POINTS[k] * c[k], 0);
};

/** Swallow-tail banner path. */
function banner(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, notch: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w / 2, y + h - notch);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

async function flag(ctx: CanvasRenderingContext2D, b: Board, side: Color, budget: number, x: number, y: number, w: number, h: number) {
  const c = counts(b, side);
  ctx.save();
  banner(ctx, x, y, w, h, 34);
  ctx.clip();
  ctx.fillStyle = themeColor("--flag-unspent");
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = themeColor("--bg");
  for (let i = -h; i < w; i += 18) {
    ctx.beginPath();
    ctx.moveTo(x + i + 4, y);
    ctx.lineTo(x + i + 18, y);
    ctx.lineTo(x + i + 18 + h, y + h);
    ctx.lineTo(x + i + 4 + h, y + h);
    ctx.fill();
  }
  let cx = x;
  for (const k of ORDER) {
    if (!c[k]) continue;
    const sw = ((POINTS[k] * c[k]) / budget) * w;
    ctx.fillStyle = themeColor(`--army-${side === "w" ? "white" : "black"}-${TONE[k]}`);
    ctx.fillRect(cx, y, sw, h);
    ctx.fillStyle = themeColor("--accent");
    ctx.fillRect(cx, y, 2, h);
    if (sw > 60) {
      const img = await loadImage(pieceUrl(`${side}${k}`));
      ctx.drawImage(img, cx + sw / 2 - 26, y + 22, 52, 52);
      ctx.fillStyle = themeColor(side === "w" ? "--army-white-fg" : "--army-black-fg");
      ctx.font = `700 30px ${UI}`;
      ctx.textAlign = "center";
      ctx.fillText(`${c[k]}`, cx + sw / 2, y + 110);
    }
    cx += sw;
  }
  ctx.restore();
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

  // Logo banner (top right)
  ctx.fillStyle = themeColor("--logo-bg");
  banner(ctx, W - 190, 24, 120, 210, 30);
  ctx.fill();
  const knight = await loadImage("/pieces/classic/wN.svg");
  ctx.drawImage(knight, W - 168, 46, 76, 76);
  ctx.fillStyle = themeColor("--logo-fg");
  ctx.font = `900 52px ${DISPLAY}`;
  ctx.textAlign = "center";
  ctx.fillText("L", W - 130, 176);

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

  // Board
  const size = 560;
  const x0 = 72;
  const y0 = 340;
  const cell = size / 8;
  ctx.fillStyle = themeColor("--frame");
  ctx.fillRect(x0 - 10, y0 - 10, size + 20, size + 20);
  for (let rank = 7; rank >= 0; rank--) {
    for (let file = 0; file < 8; file++) {
      const x = x0 + file * cell;
      const y = y0 + (7 - rank) * cell;
      ctx.fillStyle = (file + rank) % 2 === 0 ? themeColor("--board-dark") : themeColor("--board-light");
      ctx.fillRect(x, y, cell, cell);
      const p = input.board[square(file, rank)];
      if (p) ctx.drawImage(await loadImage(pieceUrl(p)), x + 3, y + 3, cell - 6, cell - 6);
    }
  }

  // Flags (right of the board)
  const budget = Math.max(1, pts(input.board, "w"), pts(input.board, "b"));
  const fx = x0 + size + 40;
  const fw = W - 72 - fx;
  const side = async (y: number, name: string, s: Color, label: string) => {
    ctx.textAlign = "left";
    ctx.fillStyle = accentText;
    ctx.font = `700 24px ${UI}`;
    ctx.fillText(label, fx, y);
    ctx.fillStyle = text;
    fit(ctx, name, fw, 34, 700, UI);
    ctx.fillText(name, fx, y + 40);
    ctx.fillStyle = muted;
    ctx.font = `600 26px ${UI}`;
    ctx.fillText(`${pts(input.board, s)} pts`, fx, y + 76);
    await flag(ctx, input.board, s, budget, fx, y + 96, fw, 150);
  };
  await side(y0 + 14, input.nameA, "w", "WHITE");
  await side(y0 + 300, input.nameB, "b", "BLACK");

  // Score
  const yScore = y0 + size + 130;
  ctx.textAlign = "left";
  if (input.score && input.games) {
    const { a, b, draws } = input.score;
    const winner = a === b ? null : a > b ? input.nameA : input.nameB;
    ctx.fillStyle = accentText;
    fit(ctx, (winner ? `${winner} ${/s$/i.test(winner) ? "win" : "wins"}` : "Dead even").toUpperCase(), W - 144, 44, 900, DISPLAY);
    ctx.fillText((winner ? `${winner} ${/s$/i.test(winner) ? "win" : "wins"}` : "Dead even").toUpperCase(), 72, yScore - 40);
    ctx.fillStyle = text;
    ctx.font = `900 120px ${DISPLAY}`;
    ctx.fillText(`${a} – ${b}`, 66, yScore + 80);
    ctx.font = `700 30px ${UI}`;
    ctx.fillText(`${input.nameA} ${a} – ${b} ${input.nameB}${draws ? ` · ${draws} draw${draws === 1 ? "" : "s"}` : ""}`, 72, yScore + 132);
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
