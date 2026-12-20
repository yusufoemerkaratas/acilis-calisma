import data from "./data/aciklamalar.json";

export interface ChapterExplanation {
  karakter: string;
  plan: string[];
  dikkat: string[];
}

export interface LineExplanation {
  fikir: string;
  neden: string;
  dikkat: string;
}

/** Strategic notes written ahead of time, kept apart from the verified repertoire data. */
export const explanations = data as {
  chapters: Record<string, ChapterExplanation>;
  lines: Record<string, LineExplanation>;
};
