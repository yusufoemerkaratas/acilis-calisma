import type { Side } from "./types";
import type { ChapterTree, TreeNode } from "./tree";
import { moverOf } from "./tree";

const BAD_NAGS = new Set(["?", "?!", "??"]);

/** A move the user must never be asked to play: avoid lines and ?, ?!, ?? moves. */
export function isForbidden(node: TreeNode): boolean {
  return node.avoid || (!!node.nag && BAD_NAGS.has(node.nag));
}

export function isUserTurn(node: TreeNode, side: Side): boolean {
  // The node's move was played by moverOf(node); the next move belongs to the other side.
  if (node.ply === 0) return side === "white";
  return moverOf(node) !== side;
}

/** Book moves the user may play from this node. */
export function expectedMoves(tree: ChapterTree, node: TreeNode): TreeNode[] {
  return node.children.map((id) => tree.nodes.get(id)!).filter((n) => !isForbidden(n));
}

/** Lines a side can drill: every line except the avoid lines. */
export function drillableLines(tree: ChapterTree) {
  return tree.lines.filter((l) => !l.avoid);
}

/**
 * Picks the opponent's reply. Avoid moves are never chosen. Branches that lead to
 * not-yet-learned lines are three times as likely.
 */
export function pickOpponentMove(
  tree: ChapterTree,
  node: TreeNode,
  isLearnedLine: (lineId: string) => boolean,
  random: () => number = Math.random,
): TreeNode | null {
  const options = node.children.map((id) => tree.nodes.get(id)!).filter((n) => !n.avoid);
  if (options.length === 0) return null;
  const weights = options.map((n) => {
    const lines = n.lineIds.filter((id) => !tree.lines.find((l) => l.id === id)?.avoid);
    return lines.some((id) => !isLearnedLine(id)) ? 3 : 1;
  });
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r < 0) return options[i];
  }
  return options[options.length - 1];
}

/** Lines credited when a drill ends at this node: lines ending here, else the node's own line. */
export function creditedLines(tree: ChapterTree, node: TreeNode): string[] {
  const ending = tree.lines
    .filter((l) => !l.avoid && tree.linePath.get(l.id)!.at(-1) === node.id)
    .map((l) => l.id);
  return ending.length ? ending : [node.ownerLine];
}

/**
 * Where a trap drill starts: right after the first opponent move with ? or ?? among the
 * line's own moves; without one, at the start of the line.
 */
export function trapStartNode(tree: ChapterTree, lineId: string, side: Side): string {
  const line = tree.lines.find((l) => l.id === lineId)!;
  const path = tree.linePath.get(lineId)!;
  for (let ply = line.fromPly; ply < path.length; ply++) {
    const node = tree.nodes.get(path[ply])!;
    if (moverOf(node) !== side && (node.nag === "?" || node.nag === "??")) return node.id;
  }
  return line.fromPly === 0 ? tree.rootId : path[line.fromPly - 1];
}
