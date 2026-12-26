// Nine colour themes (C5 "Aquila Colours", Metal v4): Dark (default), Light, Steel, Neon, Emerald, Ice.
// The colours live in src/styles/theme.css as CSS variables under html[data-theme="…"];
// this file only picks the theme, remembers it and keeps the browser chrome colour in step.

export type ThemeId = "dark" | "light" | "steel" | "neon" | "emerald" | "ice" | "blossom" | "mint" | "lilac";

export const THEMES: { id: ThemeId; label: string; note: string; group: "dark" | "light"; swatch: [string, string, string] }[] = [
  { id: "dark", group: "dark", label: "Dark", note: "Oxblood and bronze on black", swatch: ["#120708", "#8F1C2E", "#B98B4F"] },
  { id: "light", group: "light", label: "Light", note: "Brass and oxblood on parchment", swatch: ["#E6D7BA", "#8F1C2E", "#5F3F1C"] },
  { id: "steel", group: "dark", label: "Steel", note: "Roman armour metal", swatch: ["#1A1E23", "#8F1C2E", "#9AA4AE"] },
  { id: "neon", group: "dark", label: "Neon", note: "Neon Arena: violet, cyan, magenta", swatch: ["#110A2E", "#A21CAF", "#22D3EE"] },
  { id: "emerald", group: "dark", label: "Emerald", note: "Emerald Night: green and gold", swatch: ["#052018", "#0B7A56", "#C9A24A"] },
  { id: "ice", group: "light", label: "Ice", note: "Arctic white and azure", swatch: ["#E2EEF8", "#1668D0", "#2A7FD4"] },
  { id: "blossom", group: "light", label: "Blossom", note: "Pink and plum", swatch: ["#FBE9EE", "#8E2A62", "#E7C24E"] },
  { id: "mint", group: "light", label: "Mint", note: "Mint and teal", swatch: ["#E8F5EF", "#0B7A72", "#E7C24E"] },
  { id: "lilac", group: "light", label: "Lilac", note: "Lilac and violet", swatch: ["#F0EAFC", "#6D3FDB", "#E7C24E"] },
];

const KEY = "legio.theme";

export function savedTheme(): ThemeId {
  const t = localStorage.getItem(KEY);
  return THEMES.some((x) => x.id === t) ? (t as ThemeId) : "dark";
}

/** Every theme has metal tokens since Metal v3 (Dark bronze, Light brass, Steel). */
export const HAS_METAL: Record<ThemeId, boolean> = { dark: true, light: true, steel: true, neon: true, emerald: true, ice: true, blossom: true, mint: true, lilac: true };
/** Derviş, 25 Dec 2026: metallic is the default look on all three themes; the toggle switches to flat. */
const METAL_DEFAULT: Record<ThemeId, boolean> = { dark: true, light: true, steel: true, neon: true, emerald: true, ice: true, blossom: true, mint: true, lilac: true };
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

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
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
