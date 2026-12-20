import { Chess } from "chess.js";
import type { ChapterTree, TreeNode } from "./tree";

/** Where the study board is: a book node plus optional off-book moves played after it. */
export interface Cursor {
  nodeId: string;
  extra: string[];
  /** How many of the extra moves are on the board. */
  extraIndex: number;
}

export interface Position {
  fen: string;
  lastMove?: [string, string];
  lastSan?: string;
  offBook: boolean;
}

export function positionOf(tree: ChapterTree, c: Cursor): Position {
  const node = tree.nodes.get(c.nodeId)!;
  if (c.extraIndex === 0) {
    return {
      fen: node.fen,
      lastMove: node.from ? [node.from, node.to] : undefined,
      lastSan: node.san || undefined,
      offBook: false,
    };
  }
  const chess = new Chess(node.fen);
  let last: { from: string; to: string; san: string } | undefined;
  for (const san of c.extra.slice(0, c.extraIndex)) last = chess.move(san);
  return { fen: chess.fen(), lastMove: last && [last.from, last.to], lastSan: last?.san, offBook: true };
}

/** Plays a board move from the cursor's position: follows the book if possible. */
export function playMove(
  tree: ChapterTree,
  c: Cursor,
  from: string,
  to: string,
  promotion?: string,
): { cursor: Cursor; san: string } | null {
  const chess = new Chess(positionOf(tree, c).fen);
  let san: string;
  try {
    san = chess.move({ from, to, promotion: promotion ?? "q" }).san;
  } catch {
    return null;
  }
  if (c.extraIndex === 0) {
    const node = tree.nodes.get(c.nodeId)!;
    const child = node.children.find((id) => tree.nodes.get(id)!.san === san);
    if (child) return { cursor: { nodeId: child, extra: [], extraIndex: 0 }, san };
    return { cursor: { nodeId: c.nodeId, extra: [san], extraIndex: 1 }, san };
  }
  const extra = [...c.extra.slice(0, c.extraIndex), san];
  return { cursor: { nodeId: c.nodeId, extra, extraIndex: extra.length }, san };
}

/** Follows the line from a node to its end, staying in the node's own line when possible. */
export function lineEnd(tree: ChapterTree, nodeId: string): string {
  let node = tree.nodes.get(nodeId)!;
  const prefer = node.ownerLine;
  while (node.children.length) {
    const kids = node.children.map((id) => tree.nodes.get(id)!);
    const next = kids.find((k) => k.lineIds.includes(prefer)) ?? kids[0];
    node = next;
  }
  return node.id;
}

/** Children in display order: the main continuation first, avoid moves last. */
export function childrenOf(tree: ChapterTree, node: TreeNode): TreeNode[] {
  return node.children.map((id) => tree.nodes.get(id)!);
}
