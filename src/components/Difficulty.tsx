// Opponent difficulty marks (Astra, design-lab/astra-difficulty, Derviş's choice): D1 "strength bar" (112 × 28) in
// the level picker, D3 "legion dial" (54 × 28) on the opponent plate and the next-opponent line. One image per
// ladder step (public/difficulty/<bar|dial>/step-01…14.svg; Tiro = 01, Level X = 14), used as <img> so each
// SVG keeps its own gradient ids. The image is decorative: the text next to it says "Difficulty N of 14".

export function DifficultyMark({ kind, step }: { kind: "bar" | "dial"; step: number }) {
  const n = String(step + 1).padStart(2, "0");
  const [w, h] = kind === "bar" ? [112, 28] : [54, 28];
  return <img className={`diff diff--${kind}`} src={`/difficulty/${kind}/step-${n}.svg`} width={w} height={h} alt="" draggable={false} />;
}
