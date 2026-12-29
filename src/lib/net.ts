// Online or not (navigator.onLine and its events): the offline strip and the calm "needs the internet" states.
import { useSyncExternalStore } from "react";

export const useOnline = () =>
  useSyncExternalStore(
    (f) => {
      window.addEventListener("online", f);
      window.addEventListener("offline", f);
      return () => {
        window.removeEventListener("online", f);
        window.removeEventListener("offline", f);
      };
    },
    () => navigator.onLine,
  );
