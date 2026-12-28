import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/700.css";
import "@fontsource/cinzel/900.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource-variable/inter";
import "./index.css";
import "./styles/wood.css";
import "./styles/woodbg.css";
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

// PWA: offline support in production builds only (the dev server must not be cached).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // Check sw.js itself without the HTTP cache; when a new worker takes over a page that already
  // had one, reload once so the new shell, logo and icons show at once.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined));
}
