// Three colour themes (C5 "Aquila Colours"): Dark (default), Light and Steel.
// The colours live in src/styles/theme.css as CSS variables under html[data-theme="…"];
// this file only picks the theme, remembers it and keeps the browser chrome colour in step.

export type ThemeId = "dark" | "light" | "steel";

export const THEMES: { id: ThemeId; label: string; note: string; swatch: [string, string, string] }[] = [
  { id: "dark", label: "Dark", note: "Oxblood and bronze on black", swatch: ["#120708", "#8F1C2E", "#B98B4F"] },
  { id: "light", label: "Light", note: "Ink and oxblood on parchment", swatch: ["#E6D7BA", "#8F1C2E", "#5F3F1C"] },
  { id: "steel", label: "Steel", note: "Roman armour metal (preview)", swatch: ["#1A1E23", "#8F1C2E", "#9AA4AE"] },
];

const KEY = "legio.theme";

export function savedTheme(): ThemeId {
  const t = localStorage.getItem(KEY);
  return t === "light" || t === "steel" ? t : "dark";
}

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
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
