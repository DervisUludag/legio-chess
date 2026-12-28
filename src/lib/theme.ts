// Colour themes (C5 "Aquila Colours", Metal v4) and the wood boards (Astra, design-lab/astra-wood).
// The colours live in src/styles/theme.css (and src/styles/wood.css for the woods) as CSS variables under
// [data-theme="…"]; this file only picks the theme, remembers it and keeps the browser chrome colour in step.
// A wood theme also sets html[data-wood], which switches the board to its wood image and mitred frame.
// Adding a wood (e.g. W3) = one entry here with group "wood" + one token block in wood.css.

export type ThemeId = "dark" | "light" | "steel" | "neon" | "emerald" | "ice" | "blossom" | "mint" | "lilac" | "legionwood" | "walnut" | "ebony" | "greenwood";
export type ThemeGroup = "dark" | "light" | "wood";

export const THEMES: { id: ThemeId; label: string; note: string; group: ThemeGroup; swatch: [string, string, string] }[] = [
  { id: "dark", group: "dark", label: "Dark", note: "Oxblood and bronze on black", swatch: ["#120708", "#8F1C2E", "#B98B4F"] },
  { id: "light", group: "light", label: "Light", note: "Brass and oxblood on parchment", swatch: ["#E6D7BA", "#8F1C2E", "#5F3F1C"] },
  { id: "steel", group: "dark", label: "Steel", note: "Roman armour metal", swatch: ["#1A1E23", "#8F1C2E", "#9AA4AE"] },
  { id: "neon", group: "dark", label: "Neon", note: "Neon Arena: violet, cyan, magenta", swatch: ["#110A2E", "#A21CAF", "#22D3EE"] },
  { id: "emerald", group: "dark", label: "Emerald", note: "Emerald Night: green and gold", swatch: ["#052018", "#0B7A56", "#C9A24A"] },
  { id: "ice", group: "light", label: "Ice", note: "Arctic white and azure", swatch: ["#E2EEF8", "#1668D0", "#2A7FD4"] },
  { id: "blossom", group: "light", label: "Blossom", note: "Pink and plum", swatch: ["#FBE9EE", "#8E2A62", "#E7C24E"] },
  { id: "mint", group: "light", label: "Mint", note: "Mint and teal", swatch: ["#E8F5EF", "#0B7A72", "#E7C24E"] },
  { id: "lilac", group: "light", label: "Lilac", note: "Lilac and violet", swatch: ["#F0EAFC", "#6D3FDB", "#E7C24E"] },
  { id: "legionwood", group: "wood", label: "Legion wood", note: "Dark's colours on a maple and oxblood mahogany board", swatch: ["#120708", "#8F1C2E", "#C9A24A"] },
  { id: "walnut", group: "wood", label: "Walnut", note: "Walnut and maple board, espresso surround", swatch: ["#190F0B", "#8F1C2E", "#D4A556"] },
  { id: "ebony", group: "wood", label: "Ebony", note: "Ebony and boxwood board, for night play", swatch: ["#09090C", "#8F1C2E", "#CEAA67"] },
  { id: "greenwood", group: "wood", label: "Greenwood", note: "Maple and green-stained board, green-black surround", swatch: ["#071410", "#8F1C2E", "#D4AB60"] },
];
export const GROUP_LABEL: Record<ThemeGroup, string> = { dark: "Dark", light: "Light", wood: "Wood" };
export const isWood = (id: ThemeId) => THEMES.find((t) => t.id === id)?.group === "wood";

const KEY = "legio.theme";

export function savedTheme(): ThemeId {
  const t = localStorage.getItem(KEY);
  return THEMES.some((x) => x.id === t) ? (t as ThemeId) : "dark";
}

/** Every theme has metal tokens since Metal v3 (the woods inherit the dark metal ramps). */
export const HAS_METAL = Object.fromEntries(THEMES.map((t) => [t.id, true])) as Record<ThemeId, boolean>;
/** Derviş, 25 Dec 2026: metallic is the default look on every theme; the toggle switches to flat. */
const METAL_DEFAULT = Object.fromEntries(THEMES.map((t) => [t.id, true])) as Record<ThemeId, boolean>;
const metalKey = (id: ThemeId) => `legio.metal.${id}`;

export function savedMetal(id: ThemeId): boolean {
  if (!HAS_METAL[id]) return false;
  const v = localStorage.getItem(metalKey(id));
  return v === null ? METAL_DEFAULT[id] : v === "1";
}

export function setMetal(id: ThemeId, on: boolean) {
  localStorage.setItem(metalKey(id), on ? "1" : "0");
  applyTheme(id);
}

/** Wood background (Astra concept A): off by default; only shown while a wood theme is active. */
const WOODBG_KEY = "legio.woodbg";
export const savedWoodBg = (): boolean => localStorage.getItem(WOODBG_KEY) === "1";
export function setWoodBg(on: boolean) {
  localStorage.setItem(WOODBG_KEY, on ? "1" : "0");
  applyTheme(savedTheme());
}

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
  if (isWood(id)) document.documentElement.dataset.wood = id;
  else delete document.documentElement.dataset.wood;
  // the image is only fetched while this attribute is set (src/styles/woodbg.css)
  if (isWood(id) && savedWoodBg()) document.documentElement.dataset.woodbg = "";
  else delete document.documentElement.dataset.woodbg;
  if (savedMetal(id)) document.documentElement.dataset.metal = "";
  else delete document.documentElement.dataset.metal;
  const meta = document.querySelector('meta[name="theme-color"]');
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (meta && bg) meta.setAttribute("content", bg);
}

export function setTheme(id: ThemeId) {
  localStorage.setItem(KEY, id);
  applyTheme(id);
}

/** Reads a theme colour (for the share card canvas). */
export const themeColor = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
