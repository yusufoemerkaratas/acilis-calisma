import { Chess } from "chess.js";
import type { Line, PathMove, Repertoire } from "./types";

export interface ValidationError {
  lineId: string;
  message: string;
}

export interface ValidationResult {
  errors: ValidationError[];
  /** Full move path (from the start position) of every valid line. */
  paths: Map<string, PathMove[]>;
}

/** Tries a SAN move on a copy-free Chess instance; returns the canonical SAN or null. */
function tryMove(chess: Chess, san: string): string | null {
  try {
    return chess.move(san).san;
  } catch {
    return null;
  }
}

/**
 * Checks every line: known chapter and parent, fromPly within the parent's path,
 * first move different from the parent's move at the same ply, and every move legal.
 * A line whose parent is invalid is invalid too; all other lines keep working.
 */
export function validateRepertoire(rep: Repertoire): ValidationResult {
  const errors: ValidationError[] = [];
  const paths = new Map<string, PathMove[]>();
  const byId = new Map<string, Line>();
  const chapterIds = new Set(rep.chapters.map((c) => c.id));

  for (const line of rep.lines) {
    if (byId.has(line.id)) {
      errors.push({ lineId: line.id, message: "Aynı id ile ikinci bir hat var." });
      continue;
    }
    byId.set(line.id, line);
  }

  const state = new Map<string, "pending" | "done" | "failed">();

  const resolve = (line: Line): PathMove[] | null => {
    const s = state.get(line.id);
    if (s === "done") return paths.get(line.id)!;
    if (s === "failed") return null;
    if (s === "pending") {
      errors.push({ lineId: line.id, message: "Ebeveyn zinciri döngü içeriyor." });
      state.set(line.id, "failed");
      return null;
    }
    state.set(line.id, "pending");
    const fail = (message: string) => {
      errors.push({ lineId: line.id, message });
      state.set(line.id, "failed");
      return null;
    };

    if (!chapterIds.has(line.chapter)) return fail(`Bilinmeyen bölüm: "${line.chapter}".`);
    if (line.moves.length === 0) return fail("Hatta hiç hamle yok.");

    let prefix: PathMove[] = [];
    if (line.parent === null) {
      if (line.fromPly !== 0) return fail("Gövde hattında fromPly 0 olmalı.");
    } else {
      const parent = byId.get(line.parent);
      if (!parent) return fail(`Ebeveyn hat bulunamadı: "${line.parent}".`);
      if (parent.chapter !== line.chapter) return fail("Ebeveyn hat başka bir bölümde.");
      const parentPath = resolve(parent);
      if (!parentPath) return fail(`Ebeveyn hat ("${line.parent}") hatalı olduğu için bu hat yüklenemedi.`);
      if (!Number.isInteger(line.fromPly) || line.fromPly < 0 || line.fromPly > parentPath.length) {
        return fail(`fromPly (${line.fromPly}) ebeveyn yolunun uzunluğunu (${parentPath.length}) aşıyor.`);
      }
      prefix = parentPath.slice(0, line.fromPly);
    }

    const chess = new Chess();
    for (const m of prefix) chess.move(m.san);

    const own: PathMove[] = [];
    for (let i = 0; i < line.moves.length; i++) {
      const m = line.moves[i];
      const san = tryMove(chess, m.san);
      if (!san) {
        const ply = line.fromPly + i;
        const num = Math.floor(ply / 2) + 1;
        return fail(`Yasal olmayan hamle: ${num}${ply % 2 === 0 ? "." : "..."}${m.san} (yarım hamle ${ply + 1}).`);
      }
      own.push({ ...m, san, sourceLine: line.id });
    }

    if (line.parent !== null) {
      const parentPath = paths.get(line.parent)!;
      const parentMove = parentPath[line.fromPly];
      // When the parent has no move at this ply the line extends the parent instead of branching.
      if (parentMove && parentMove.san === own[0].san) {
        return fail(`İlk hamle (${own[0].san}) ebeveynin aynı yarım hamlesiyle aynı; dal gerçek bir alternatif değil.`);
      }
    }

    const full = [...prefix, ...own];
    paths.set(line.id, full);
    state.set(line.id, "done");
    return full;
  };

  for (const line of byId.values()) resolve(line);
  return { errors, paths };
}
