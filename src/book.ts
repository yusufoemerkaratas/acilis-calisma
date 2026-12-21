import data from "./data/repertuvar.json";
import extra from "./data/ek-repertuvar.json";
import type { Repertoire } from "./core/types";
import { buildBook } from "./core/tree";

/** Verified base repertoire plus chapters added later (engine-checked, see their comments). */
export const repertoire: Repertoire = {
  chapters: [...(data as Repertoire).chapters, ...(extra as Repertoire).chapters],
  lines: [...(data as Repertoire).lines, ...(extra as Repertoire).lines],
};

/** The repertoire, validated and built into one tree per chapter, once at startup. */
export const book = buildBook(repertoire);
