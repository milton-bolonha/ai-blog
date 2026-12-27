import { useSyncExternalStore } from "react";
import { createReadingProgress } from "../lib/reading-progress.cjs";

const progress = createReadingProgress(typeof window === "undefined" ? null : window);

export default function useReadingProgress() {
  const state = useSyncExternalStore(progress.subscribe, progress.snapshot, progress.serverSnapshot);
  return { ...state, toggle: progress.toggle };
}
