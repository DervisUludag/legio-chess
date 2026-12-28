// "Icon guide": every icon the app's buttons use, with its name and what it does (NOTES.md wording).
// Linked from Settings and the drawer; the first-use tip in the editor and the game points here.
import { ScreenHead } from "./ScreenHead";
import { Icon, IconBtn } from "./Icon";
import { ICON_GROUPS, type IconId } from "../lib/icons";

/** Icons that appear on a button somewhere in the app (the set has a few more for later). */
const USED_ICONS: IconId[] = [
  "undo",
  "clear-board",
  "normal-start",
  "mirror",
  "swap-colours",
  "remove-piece",
  "swap-piece",
  "promote",
  "hint",
  "flip-board",
  "offer-draw",
  "resign",
  "more",
  "options",
  "review-graph",
  "play",
  "pause",
  "fast-forward-x4",
  "speed-fast",
  "skip-to-end",
  "show-result",
  "watch-short",
  "share",
  "copy-link",
  "save-image",
  "edit",
  "back",
  "close",
  "done",
  "tab-home",
  "tab-battle",
  "tab-play",
  "tab-learn",
  "drawer-march",
  "drawer-puzzles",
  "drawer-friends",
  "drawer-settings",
  "drawer-credits",
  "drawer-youtube",
  "drawer-tiktok",
  "drawer-soon",
  "drawer-account",
  "drawer-signin",
  "drawer-signout",
];

/** The guide's name where the button's tooltip names the current side. */
const NAME: Partial<Record<IconId, string>> = { mirror: "Mirror an army" };

/** Extra words where the app uses an icon a second way. */
const ALSO: Partial<Record<IconId, string>> = {
  "skip-to-end": "In a replay it jumps to the last move; turned around, to the first.",
  play: "In the games table it opens that game's moves.",
  mirror: "The editor copies the army you are editing.",
  options: "In a battle: the fight settings (number of games, engine strength, watch speed).",
};

export function IconGuide({ onBack }: { onBack: () => void }) {
  return (
    <section className="view icon-guide">
      <ScreenHead lead={<IconBtn icon="back" label="Back" tip="Back" onClick={onBack} className="ibtn--plain iconbtn--back" />} title="Icon guide" />
      <p className="dim">What each button means. In the app, hover over an icon or long-press it to see its name.</p>
      {ICON_GROUPS.map((g) => {
        const icons = g.icons.filter((i) => USED_ICONS.includes(i.id));
        if (!icons.length) return null;
        return (
          <section key={g.title} className="icon-group" aria-labelledby={`icons-${g.title}`}>
            <h2 className="display-h" id={`icons-${g.title}`}>
              {g.title}
            </h2>
            <ul className="icon-list">
              {icons.map((i) => (
                <li key={i.id}>
                  <span className="icon-list__tile">
                    <Icon id={i.id} />
                  </span>
                  <span>
                    <b>{NAME[i.id] ?? i.tip}</b>
                    <span className="dim">
                      {i.meaning}.{ALSO[i.id] ? ` ${ALSO[i.id]}` : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
