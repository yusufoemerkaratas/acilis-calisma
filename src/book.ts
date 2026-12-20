import data from "./data/repertuvar.json";
import type { Repertoire } from "./core/types";
import { buildBook } from "./core/tree";

/** The repertoire, validated and built into one tree per chapter, once at startup. */
export const book = buildBook(data as Repertoire);
