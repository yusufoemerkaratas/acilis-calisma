import { Chess, DEFAULT_POSITION } from "chess.js";
import type { Chapter, Line, Nag, PathMove, Repertoire } from "./types";
import { validateRepertoire, type ValidationError } from "./validate";

export interface TreeNode {
  /** SAN path from the start position joined with spaces; "" for the root. */
  id: string;
  parentId: string | null;
  ply: number;
  san: string;
  /** From/to squares and promotion piece, for arrows and board moves. */
  from: string;
  to: string;
  promotion?: string;
  fen: string;
  comment: string;
  nag?: Nag;
  /** Line whose own moves defined this node first (JSON order). */
  ownerLine: string;
  /** Every line whose full path passes through this node. */
  lineIds: string[];
  trap: boolean;
  avoid: boolean;
  children: string[];
}

export interface ChapterTree {
  chapter: Chapter;
  rootId: string;
  nodes: Map<string, TreeNode>;
  /** Position key (FEN without move counters) → node ids reaching that position. */
  byFen: Map<string, string[]>;
  /** Valid lines of this chapter in JSON order. */
  lines: Line[];
  /** Node ids along each line's full path, root excluded. */
  linePath: Map<string, string[]>;
}

export interface Book {
  chapters: Chapter[];
  trees: Map<string, ChapterTree>;
  lines: Map<string, Line>;
  errors: ValidationError[];
}

/** Position key: piece placement, side to move, castling and en passant. */
export function fenKey(fen: string): string {
  return fen.split(" ").slice(0, 4).join(" ");
}

function addToIndex(index: Map<string, string[]>, key: string, id: string) {
  const list = index.get(key);
  if (list) list.push(id);
  else index.set(key, [id]);
}

function buildChapterTree(chapter: Chapter, lines: Line[], paths: Map<string, PathMove[]>): ChapterTree {
  const rootId = "";
  const nodes = new Map<string, TreeNode>();
  nodes.set(rootId, {
    id: rootId, parentId: null, ply: 0, san: "", from: "", to: "", fen: DEFAULT_POSITION,
    comment: "", ownerLine: "", lineIds: [], trap: false, avoid: false, children: [],
  });
  const byFen = new Map<string, string[]>();
  addToIndex(byFen, fenKey(DEFAULT_POSITION), rootId);
  const linePath = new Map<string, string[]>();
  const lineById = new Map(lines.map((l) => [l.id, l]));

  for (const line of lines) {
    const path = paths.get(line.id)!;
    const chess = new Chess();
    let parent = nodes.get(rootId)!;
    const ids: string[] = [];
    for (const move of path) {
      const result = chess.move(move.san);
      const id = parent.id === "" ? result.san : `${parent.id} ${result.san}`;
      let node = nodes.get(id);
      if (!node) {
        const owner = lineById.get(move.sourceLine)!;
        node = {
          id, parentId: parent.id, ply: parent.ply + 1, san: result.san,
          from: result.from, to: result.to, promotion: result.promotion,
          fen: chess.fen(), comment: move.comment, nag: move.nag,
          ownerLine: owner.id, lineIds: [], trap: !!owner.trap, avoid: !!owner.avoid, children: [],
        };
        nodes.set(id, node);
        parent.children.push(id);
        addToIndex(byFen, fenKey(node.fen), id);
      }
      node.lineIds.push(line.id);
      ids.push(id);
      parent = node;
    }
    linePath.set(line.id, ids);
  }

  // Avoid moves always come last; otherwise keep JSON order (stable sort).
  for (const node of nodes.values()) {
    node.children.sort((a, b) => Number(nodes.get(a)!.avoid) - Number(nodes.get(b)!.avoid));
  }

  return { chapter, rootId, nodes, byFen, lines, linePath };
}

export function buildBook(rep: Repertoire): Book {
  const { errors, paths } = validateRepertoire(rep);
  const trees = new Map<string, ChapterTree>();
  const lines = new Map<string, Line>();
  for (const line of rep.lines) if (paths.has(line.id)) lines.set(line.id, line);
  for (const chapter of rep.chapters) {
    const chapterLines = rep.lines.filter((l) => l.chapter === chapter.id && paths.has(l.id));
    trees.set(chapter.id, buildChapterTree(chapter, chapterLines, paths));
  }
  return { chapters: rep.chapters, trees, lines, errors };
}

/** Book positions in every chapter matching this FEN (move counters ignored). */
export function findByFen(book: Book, fen: string): { chapterId: string; nodeId: string }[] {
  const key = fenKey(fen);
  const hits: { chapterId: string; nodeId: string }[] = [];
  for (const [chapterId, tree] of book.trees) {
    for (const nodeId of tree.byFen.get(key) ?? []) hits.push({ chapterId, nodeId });
  }
  return hits;
}

/** Move number label: "7." for White, "7..." for Black. */
export function moveNumber(ply: number): string {
  const num = Math.floor((ply - 1) / 2) + 1;
  return ply % 2 === 1 ? `${num}.` : `${num}...`;
}

/** The side that played the move of this node. */
export function moverOf(node: TreeNode): "white" | "black" {
  return node.ply % 2 === 1 ? "white" : "black";
}
