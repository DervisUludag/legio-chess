// Learn's sections (the hub: March · Puzzles · Lessons) and the remembered one.
export type LearnSec = "march" | "puzzles" | "lessons";
export const LEARN_SECS: LearnSec[] = ["march", "puzzles", "lessons"];
export const SEC_KEY = "legio.learnSec";
export const savedSec = (): LearnSec => {
  const v = localStorage.getItem(SEC_KEY) as LearnSec | null;
  return v && LEARN_SECS.includes(v) ? v : "march";
};
