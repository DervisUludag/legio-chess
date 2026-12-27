// The opponent picker (levels round, difficulty visuals): the fourteen ladder steps as rows, the four beginner bots
// then Stockfish's levels I-X, each with its name, a plain hint and the D1 strength bar. One choice across both
// groups. The bar shows only the order of difficulty, not a rating.
import { DifficultyMark } from "./Difficulty";
import { difficultyWords, STEPS, type Step } from "../lib/ladder";

export function LevelPicker({ step, onPick }: { step: number; onPick: (step: number) => void }) {
  const row = (s: Step) => (
    <button
      key={s.step}
      type="button"
      role="radio"
      aria-checked={step === s.step}
      aria-label={`${s.name}, ${s.hint}. ${difficultyWords(s.step)}`}
      className={`lvl-row${step === s.step ? " lvl-row--on" : ""}`}
      onClick={() => onPick(s.step)}
    >
      <span className="lvl-row__text">
        <b>{s.name}</b>
        <span className="dim">{s.hint}</span>
      </span>
      <DifficultyMark kind="bar" step={s.step} />
    </button>
  );
  return (
    <div className="lvl-pick">
      <span className="field-label lvl-pick__head">
        <span>Beginners · they make the mistakes learners make</span>
        <span aria-hidden="true">Difficulty</span>
      </span>
      <div className="lvl-rows" role="radiogroup" aria-label="Beginner opponents">
        {STEPS.filter((s) => s.beginner).map(row)}
      </div>
      <span className="field-label lvl-pick__head">
        <span>Stockfish levels</span>
        <span aria-hidden="true">Difficulty</span>
      </span>
      <div className="lvl-rows" role="radiogroup" aria-label="Stockfish level">
        {STEPS.filter((s) => s.level).map(row)}
      </div>
    </div>
  );
}
