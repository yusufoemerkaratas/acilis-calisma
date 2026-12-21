import { create } from "zustand";
import { loadJson, saveJson } from "./storage";

export interface Settings {
  boardTheme: "brown" | "blue";
  coordinates: boolean;
  sound: boolean;
  arrows: boolean;
  engineDepth: number;
  opponentDelayMs: number;
  /** Seconds a comment stays in drill mode; 0 means until the next move. */
  commentSeconds: number;
  appTheme: "dark" | "light";
  treeComments: boolean;
  engineOn: boolean;
}

export const defaultSettings: Settings = {
  boardTheme: "brown",
  coordinates: true,
  sound: true,
  arrows: true,
  engineDepth: 18,
  opponentDelayMs: 600,
  commentSeconds: 3,
  appTheme: "dark",
  treeComments: false,
  engineOn: true,
};

const KEY = "acilis.settings.v1";

interface SettingsStore extends Settings {
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>((set) => ({
  ...loadJson(KEY, defaultSettings),
  update: (patch) => set(patch),
  reset: () => set(defaultSettings),
}));

useSettings.subscribe((s) => {
  const { update: _u, reset: _r, ...data } = s;
  saveJson(KEY, data);
});
