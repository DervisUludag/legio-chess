// The "New version available · Reload" toast above the tab bar (src/lib/update.ts). Never reloads by itself.
import { useState } from "react";
import { applyUpdate, useUpdate } from "../lib/update";

export function UpdateToast() {
  const waiting = useUpdate();
  const [later, setLater] = useState<ServiceWorker | null>(null);
  if (!waiting || later === waiting) return null;
  return (
    <div className="update-toast" role="status" aria-live="polite">
      <span className="update-toast__text">
        <b>New version available</b>
        <span className="dim">Your game is saved.</span>
      </span>
      <button type="button" className="btn btn--primary btn--sm" onClick={applyUpdate}>
        Reload
      </button>
      <button type="button" className="update-toast__x" onClick={() => setLater(waiting)} aria-label="Not now">
        ×
      </button>
    </div>
  );
}
