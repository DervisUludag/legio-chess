import { startUpdates } from "./lib/update";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/700.css";
import "@fontsource/cinzel/900.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource-variable/inter";
import "./index.css";
import "./styles/wood.css";
import "./styles/woodbg.css";
import "./styles/desktop.css";
import App from "./App.tsx";
import { applyTheme, savedTheme } from "./lib/theme";
import { initMotion } from "./lib/motion";
import { initCloud } from "./lib/cloud";

applyTheme(savedTheme());
initMotion();
// Before the app rewrites the address bar: it may carry an email sign-in link.
initCloud();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA: offline support in production builds only (the dev server must not be cached). A new build installs a
// new worker that waits; the app shows "New version available · Reload" (src/lib/update.ts) and swaps only on tap.
if (import.meta.env.PROD && "serviceWorker" in navigator) startUpdates();
