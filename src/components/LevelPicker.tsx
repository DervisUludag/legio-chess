// The opponent picker (levels round): the four beginner bots as rows with a plain hint, then Stockfish's
// levels I-X. One choice across both groups: picking a beginner clears the levels row and back.
import { Standards } from "./Ui";
import { BEGINNERS } from "../lib/bot";
import { STEPS, stepOfLevel } from "../lib/ladder";

export function LevelPicker({ step, onPick }: { step: number; onPick: (step: number) => void }) {
  const level = STEPS[step]?.level?.level ?? 0;
  return (
    <div className="lvl-pick">
      <span className="field-label">Beginners · they make the mistakes learners make</span>
      <div className="beginners" role="radiogroup" aria-label="Beginner opponents">
        {BEGINNERS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            role="radio"
            aria-checked={step === i}
            className={`beginner${step === i ? " beginner--on" : ""}`}
            onClick={() => onPick(i)}
          >
            <b>{b.name}</b>
            <span className="dim">{b.hint}</span>
          </button>
        ))}
      </div>
      <span className="field-label">Stockfish levels{level ? ` · ${level}/10 ${STEPS[step].level!.label}` : ""}</span>
      <Standards level={level} onPick={(n) => onPick(stepOfLevel(n))} label="Stockfish level" />
    </div>
  );
}
