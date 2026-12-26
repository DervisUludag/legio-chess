// Share card: a 1080 x 1350 PNG with the battle, the armies and the simulation score.
import { FILES, describe, points, square, type Board } from "./position";
import type { Score } from "./sim";

const W = 1080;
const H = 1350;
const GOLD = "#d9a94a";
const CREAM = "#f3e7cf";
const LIGHT = "#e3c393";
const DARK = "#9a6640";

const images = new Map<string, Promise<HTMLImageElement>>();
const pieceImage = (code: string) => {
  if (!images.has(code)) {
    images.set(
      code,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `/pieces/${code}.svg`;
      }),
    );
  }
  return images.get(code)!;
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

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight = 800, family = "Georgia, 'Times New Roman', serif") {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxWidth && s > 18);
}

export async function renderCard(input: CardInput): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1d140d");
  bg.addColorStop(1, "#0d0906");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(217,169,74,0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 30px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("DECIDE IN 3  ·  WHO WINS?", W / 2, 96);
  ctx.fillStyle = CREAM;
  fitText(ctx, input.title, W - 140, 64);
  ctx.fillText(input.title, W / 2, 172);

  // Board
  const size = 640;
  const x0 = (W - size) / 2;
  const y0 = 216;
  const cell = size / 8;
  ctx.fillStyle = "#3a2717";
  ctx.fillRect(x0 - 14, y0 - 14, size + 28, size + 28);
  for (let rank = 7; rank >= 0; rank--) {
    for (let file = 0; file < 8; file++) {
      const x = x0 + file * cell;
      const y = y0 + (7 - rank) * cell;
      ctx.fillStyle = (file + rank) % 2 === 0 ? DARK : LIGHT;
      ctx.fillRect(x, y, cell, cell);
      const p = input.board[square(file, rank)];
      if (p) ctx.drawImage(await pieceImage(p), x + 4, y + 4, cell - 8, cell - 8);
    }
  }
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillStyle = "rgba(243,231,207,0.6)";
  FILES.forEach((f, i) => ctx.fillText(f, x0 + i * cell + cell / 2, y0 + size + 34));

  // Armies
  const yArmies = y0 + size + 92;
  const col = (x: number, name: string, color: "w" | "b", label: string) => {
    ctx.fillStyle = GOLD;
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillText(label, x, yArmies);
    ctx.fillStyle = CREAM;
    fitText(ctx, name, 420, 38);
    ctx.fillText(name, x, yArmies + 46);
    ctx.font = "500 24px system-ui, sans-serif";
    ctx.fillStyle = "rgba(243,231,207,0.75)";
    ctx.fillText(`${describe(input.board, color)} · ${points(input.board, color)} pts`, x, yArmies + 84);
  };
  col(W * 0.27, input.nameA, "w", "WHITE");
  col(W * 0.73, input.nameB, "b", "BLACK");
  ctx.fillStyle = GOLD;
  ctx.font = "800 40px Georgia, serif";
  ctx.fillText("vs", W / 2, yArmies + 46);

  // Score
  const yScore = yArmies + 170;
  if (input.score && input.games) {
    const { a, b, draws } = input.score;
    ctx.fillStyle = CREAM;
    ctx.font = "800 72px Georgia, serif";
    ctx.fillText(`${a}  –  ${b}`, W / 2, yScore);
    ctx.font = "500 26px system-ui, sans-serif";
    ctx.fillStyle = "rgba(243,231,207,0.75)";
    const verdict = a === b ? "Dead even" : `${a > b ? input.nameA : input.nameB} wins`;
    ctx.fillText(`${verdict} · ${input.games} games, colours swapped · ${draws} draw${draws === 1 ? "" : "s"}`, W / 2, yScore + 44);
  } else {
    ctx.fillStyle = CREAM;
    ctx.font = "800 56px Georgia, serif";
    ctx.fillText("Who wins? You decide.", W / 2, yScore);
  }

  ctx.fillStyle = GOLD;
  ctx.font = "600 24px system-ui, sans-serif";
  ctx.fillText(`Try it yourself: ${input.link}`, W / 2, H - 62);
  return canvas;
}

export async function cardBlob(input: CardInput): Promise<Blob> {
  const canvas = await renderCard(input);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
