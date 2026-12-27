// Dev-only page for scripts/banner-fit.mjs: renders banners for the cases in window.__cases at several
// widths and reports anything that spills out of the cloth. Not part of the app build.
import { createRoot } from "react-dom/client";
import "../src/index.css";
import { Vexillum } from "../src/components/Vexillum";
import { budgetOf } from "../src/components/Ui";
import { fromFen } from "../src/lib/position";
import { armyName } from "../src/lib/army";

type Case = { fen: string; nameA?: string; nameB?: string };
const w = window as unknown as { __cases: Case[]; __widths: number[]; __check: () => string[] };
const cases = w.__cases ?? [];
const widths = w.__widths ?? [140, 170, 210];

function App() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 8 }}>
      {cases.flatMap((c, n) => {
        const board = fromFen(c.fen);
        const budget = budgetOf(board);
        return widths.map((px) => (
          <div key={`${n}-${px}`} data-case={n} data-width={px} style={{ display: "flex", gap: 4, width: px * 2 + 4 }}>
            <div style={{ width: px }}>
              <Vexillum board={board} side="w" name={c.nameA ?? armyName(board, "w")} budget={budget} lit />
            </div>
            <div style={{ width: px }}>
              <Vexillum board={board} side="b" name={c.nameB ?? armyName(board, "b")} budget={budget} />
            </div>
          </div>
        ));
      })}
    </div>
  );
}

w.__check = () => {
  const out: string[] = [];
  document.querySelectorAll<HTMLElement>("[data-case]").forEach((pair) => {
    pair.querySelectorAll<HTMLElement>(".vex").forEach((vex, side) => {
      const where = `case ${pair.dataset.case} @${pair.dataset.width}px ${side ? "B" : "A"} "${vex.querySelector(".vex__name")?.textContent}"`;
      const body = vex.querySelector<HTMLElement>(".vex__body")!;
      const r = body.getBoundingClientRect();
      if (body.scrollHeight > body.clientHeight + 1) out.push(`${where}: content taller than the cloth (${body.scrollHeight} > ${body.clientHeight})`);
      body.querySelectorAll<HTMLElement>("*").forEach((el) => {
        const e = el.getBoundingClientRect();
        if (!e.width && !e.height) return;
        // the stripe's end lozenges sit just outside it; the rotated lozenge's box is √2 larger than it looks
        const pad = el.classList.contains("vex__stripe") ? 8 : 1;
        const padY = el.classList.contains("vex__loz") ? 4 : 1;
        if (e.left < r.left - pad || e.right > r.right + pad || e.top < r.top - padY || e.bottom > r.bottom + padY)
          out.push(`${where}: ${el.className || el.tagName} outside the cloth`);
        if (!el.classList.contains("vex__stripe") && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !(el instanceof HTMLImageElement)) out.push(`${where}: ${el.className || el.tagName} text cut (${el.scrollWidth} > ${el.clientWidth})`);
      });
      const emblem = body.querySelector<HTMLElement>(".vex__emblem")!.getBoundingClientRect();
      if (emblem.height < 12) out.push(`${where}: emblem squeezed to ${emblem.height.toFixed(1)} px`);
    });
  });
  return out;
};

createRoot(document.getElementById("root")!).render(<App />);
