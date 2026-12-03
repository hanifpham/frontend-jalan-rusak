import { useSyncExternalStore } from "react";

// Keep the automatic desktop selection in sync with the two-column layout.
const desktopQuery = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getSnapshot() {
  return window.matchMedia(desktopQuery).matches;
}

export function useDesktopMessages() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
