// Home's Learn card (Derviş, 28 Dec 2026), in the Play card's layout: "— LEARN —", one status line (the March's
// current stop, this span's lamps, the puzzle rating) and one red button in three equal parts, each opening Learn on
// its section. Reads only local state (no pool fetch on Home).
import { Icon } from "./Icon";
import { LampIcon } from "./Lamps";
import { ROMAN } from "./Ui";
import { lampState } from "../lib/lamps";
import { LESSON_LIST, marchState } from "../lib/progress";
import { useTraining } from "../lib/pool";
import { RD_SETTLED } from "../lib/puzzleRating";
import type { LearnSec } from "../lib/learnSec";
import type { IconId } from "../lib/icons";

const PARTS: { id: LearnSec; label: string; icon: IconId; aria: string }[] = [
  { id: "march", label: "March", icon: "drawer-march", aria: "Learn: Signifer's March" },
  { id: "puzzles", label: "Puzzles", icon: "drawer-puzzles", aria: "Learn: Puzzles, the Daily Puzzle and training" },
  { id: "lessons", label: "Lessons", icon: "tab-learn", aria: "Learn: Lessons" },
];

export function LearnCard({ onOpen }: { onOpen: (s: LearnSec) => void }) {
  const lamps = lampState();
  const t = useTraining();
  const k = marchState().findIndex((s) => s.state === "current");
  const march = k >= 0 ? `${ROMAN[k]} ${LESSON_LIST[k].stop}` : "all 50 stops";
  const rating = `${Math.round(t.r)}${t.rd > RD_SETTLED ? "?" : ""}`;
  return (
    <article className="play-card learn-card" aria-labelledby="learn-card-title">
      <div className="play-card__head">
        <div className="play-card__titles">
          <span className="orn-lab" id="learn-card-title">
            Learn
          </span>
          <span className="play-card__line learn-card__line">
            March: <b>{march}</b> · Daily: {lamps.inSpan}/7 lamps · Rating {rating}
          </span>
        </div>
        <span className="learn-card__streak" title={`${lamps.streak}-day streak`}>
          <LampIcon lamp={lamps.today} />
          <b>{lamps.streak}</b>
          <span className="sr-only">-day streak</span>
        </span>
      </div>
      <div className="btn btn--primary seg-go" role="group" aria-label="Open Learn">
        {PARTS.map((p) => (
          <button key={p.id} type="button" className="seg-go__b" aria-label={p.aria} onClick={() => onOpen(p.id)}>
            <Icon id={p.icon} />
            <span>{p.label}</span>
          </button>
        ))}
      </div>
    </article>
  );
}
