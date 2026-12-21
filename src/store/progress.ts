import { create } from "zustand";
import { applyResult, isDue, isLearned, type LineProgress } from "../core/leitner";
import { loadJson, saveJson } from "./storage";

const KEY = "acilis.progress.v1";

interface ProgressStore {
  lines: Record<string, LineProgress>;
  record: (lineIds: string[], perfect: boolean) => void;
  replace: (lines: Record<string, LineProgress>) => void;
  reset: () => void;
}

export const useProgress = create<ProgressStore>((set) => ({
  lines: loadJson<{ lines: Record<string, LineProgress> }>(KEY, { lines: {} }).lines,
  record: (lineIds, perfect) =>
    set((s) => {
      const lines = { ...s.lines };
      const today = new Date();
      for (const id of lineIds) lines[id] = applyResult(lines[id], perfect, today);
      return { lines };
    }),
  replace: (lines) => set({ lines }),
  reset: () => set({ lines: {} }),
}));

useProgress.subscribe((s) => saveJson(KEY, { lines: s.lines }));

export function learnedLine(lineId: string): boolean {
  return isLearned(useProgress.getState().lines[lineId]);
}

export function dueLineIds(allIds: string[], lines: Record<string, LineProgress>): string[] {
  const today = new Date();
  return allIds.filter((id) => isDue(lines[id], today));
}
