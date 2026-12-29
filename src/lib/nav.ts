// Opening a screen from deep inside a component that has no App callback (the rank sheet, Settings rows):
// the App listens for this event and navigates.
export type NavView = "xp" | "friends" | "lesson-enpassant";
export const NAV_EVENT = "legio:nav";
export const openView = (v: NavView) => window.dispatchEvent(new CustomEvent<NavView>(NAV_EVENT, { detail: v }));
