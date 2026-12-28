// "How XP works" (Derviş, 28 Dec 2026): every way to earn XP, its amount and its limits, then the ten ranks and the
// Aquilifer title. Built from the same numbers the game pays with (lib/xpRules.ts, RANKS in xp.ts, the boss bonuses
// in progress.ts, the beginner bots in bot.ts), so it can't drift. /?view=xp; linked from the rank sheet, Settings
// and the drawer's rank row.
import type { ReactNode } from "react";
import { ScreenHead } from "./ScreenHead";
import { Icon, IconBtn } from "./Icon";
import { LampIcon } from "./Lamps";
import { XpBar } from "./Rank";
import { ROMAN } from "./Ui";
import { EagleMark } from "./NameTitle";
import { XP_RULES as R } from "../lib/xpRules";
import { RANKS, rankImg, rankProgress, useXp } from "../lib/xp";
import { AQUILIFER, CHAPTERS, LESSON_LIST, isAquilifer } from "../lib/progress";
import { BEGINNERS } from "../lib/bot";
import type { IconId } from "../lib/icons";

const fmt = (n: number) => n.toLocaleString("en-US");
type Row = { what: ReactNode; xp: ReactNode; limit: ReactNode; mark?: ReactNode };

function Group({ id, icon, title, lead, rows }: { id: string; icon: IconId; title: string; lead?: ReactNode; rows: Row[] }) {
  return (
    <section className="xpg-group" aria-labelledby={`xpg-${id}`}>
      <h2 className="xpg-group__head" id={`xpg-${id}`}>
        <span className="icon-list__tile" aria-hidden="true">
          <Icon id={icon} />
        </span>
        <span className="display-h">{title}</span>
      </h2>
      {lead ? <p className="dim xpg-lead">{lead}</p> : null}
      <table className="xpg-table">
        <thead className="sr-only">
          <tr>
            <th scope="col">Source</th>
            <th scope="col">XP</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, n) => (
            <tr key={n}>
              <th scope="row">
                <span className="xpg-what">
                  {r.mark}
                  <b>{r.what}</b>
                </span>
                <span className="dim xpg-limit">{r.limit}</span>
              </th>
              <td className="xpg-xp">{r.xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function XpGuide({ onBack }: { onBack: () => void }) {
  const { xp } = useXp();
  const { i } = rankProgress(xp);
  const bosses = LESSON_LIST.filter((l) => l.boss);
  const plus = (n: number) => `+${fmt(n)}`;
  const half = (n: number) => Math.max(1, Math.round(n * R.drawShare));
  const groups: Parameters<typeof Group>[0][] = [
    {
      id: "march",
      icon: "drawer-march",
      title: "Signifer's March",
      lead: "Fifty stops in five chapters. Each exercise you pass is a stitch.",
      rows: [
        { what: "A stitch", xp: plus(R.stitch), limit: "Once per exercise" },
        { what: "A stop done", xp: plus(R.stopDone), limit: "The first time a stop reaches its pass mark" },
        ...bosses.map((b) => ({
          what: `Boss · ${b.stop}`,
          xp: plus(b.bonus ?? R.stopDone),
          limit: `Ends chapter ${ROMAN[b.chapter - 1]} · ${CHAPTERS[b.chapter - 1].name}; once, plus ${R.stitch} for the stitch`,
        })),
      ],
    },
    {
      id: "daily",
      icon: "drawer-puzzles",
      title: "Daily Puzzle",
      lead: "Your first solve of the day lights that day's lamp.",
      rows: [
        { what: "Gold lamp", mark: <LampIcon lamp="gold" />, xp: plus(R.lampGold), limit: "Solved without a hint · once a day" },
        { what: "Bronze lamp", mark: <LampIcon lamp="bronze" />, xp: plus(R.lampBronze), limit: "Solved with a hint · once a day" },
        { what: "Grey lamp", mark: <LampIcon lamp="grey" />, xp: "0", limit: "Answer shown: the day still counts for your span" },
        { what: `A span of ${R.spanLength} lamps`, xp: plus(R.span), limit: `Every ${R.spanLength} days in a row` },
        { what: "Extra puzzle", xp: plus(R.extra), limit: `Once each; ${R.extraHint} with a hint; no lamp` },
      ],
    },
    {
      id: "training",
      icon: "drawer-puzzles",
      title: "Puzzle training",
      lead: "Rated puzzles: your first try at each one moves your puzzle rating.",
      rows: [{ what: "A solve", xp: plus(R.training), limit: `First try only, hint or not · ${R.trainingPerDay} paid a day (${R.training * R.trainingPerDay} XP)` }],
    },
    {
      id: "battles",
      icon: "tab-battle",
      title: "Battles",
      rows: [{ what: "A battle watched", xp: plus(R.battle), limit: `To the end, not skipped · ${R.battlesPerDay} paid a day (${R.battle * R.battlesPerDay} XP)` }],
    },
    {
      id: "play",
      icon: "tab-play",
      title: "Play vs the computer",
      lead: `A draw pays half a win, an odds game half again. A loss pays nothing, and so does a game with more than ${R.maxUndos} undos.`,
      rows: [
        ...BEGINNERS.map((b) => ({ what: `Win vs ${b.name}`, xp: plus(b.xp), limit: `Draw ${plus(half(b.xp))} · ${b.hint}` })),
        {
          what: "Win vs Stockfish, level N",
          xp: `+${R.stockfishPerLevel} × N`,
          limit: `Level 1 ${plus(R.stockfishPerLevel)} … level 10 ${plus(R.stockfishPerLevel * 10)}; an exact depth counts as level depth ÷ 2`,
        },
      ],
    },
    {
      id: "friends",
      icon: "drawer-friends",
      title: "Friends and online",
      rows: [
        { what: "A friend on the same phone", xp: "0", limit: "Just for fun" },
        { what: "An online game", xp: "0", limit: "Online wins count on the weekly board and the global board instead" },
      ],
    },
  ];
  return (
    <section className="view xp-guide">
      <ScreenHead lead={<IconBtn icon="back" label="Back" tip="Back" onClick={onBack} className="ibtn--plain iconbtn--back" />} title="XP guide" />
      <p className="dim xpg-lead">How XP works: every way to earn it, what it pays and its limits.</p>
      <div className="xpg-now">
        <img src={rankImg(i)} alt="" />
        <div>
          <span className="lab">You: {RANKS[i].name}{isAquilifer() ? ` · ${AQUILIFER}` : ""}</span>
          <XpBar xp={xp} />
        </div>
      </div>
      <div className="xpg-grid">
        {groups.map((g) => (
          <Group key={g.id} {...g} />
        ))}
        <section className="xpg-group xpg-ranks" aria-labelledby="xpg-ranks">
          <h2 className="xpg-group__head" id="xpg-ranks">
            <img className="xpg-coin" src={rankImg(i)} alt="" />
            <span className="display-h">Ranks</span>
          </h2>
          <p className="dim xpg-lead">XP never goes down, so a rank once earned is kept.</p>
          <table className="xpg-table">
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">From</th>
              </tr>
            </thead>
            <tbody>
              {RANKS.map((r, n) => (
                <tr key={r.name} className={n === i ? "xpg-on" : undefined}>
                  <th scope="row">
                    <span className="xpg-what">
                      <img className="xpg-rank" src={rankImg(n)} alt="" />
                      <b>
                        {ROMAN[n]} · {r.name}
                      </b>
                    </span>
                    <span className="dim xpg-limit">{r.note}</span>
                  </th>
                  <td className="xpg-xp">{fmt(r.xp)} XP</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="xpg-title">
            <EagleMark t={{ aquilifer: true }} />
            <span>
              <span>
                <b>{AQUILIFER}</b> · a title, not a rank
              </span>
              <span className="dim xpg-limit">Finish all {LESSON_LIST.length} stops of Signifer's March (the last boss: {bosses[bosses.length - 1]?.stop}). Friends see the gold eagle next to your name.</span>
            </span>
          </div>
        </section>
      </div>
    </section>
  );
}
