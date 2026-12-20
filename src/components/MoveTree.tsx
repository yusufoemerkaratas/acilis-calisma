import { useEffect, useRef, type ReactNode } from "react";
import type { ChapterTree, TreeNode } from "../core/tree";
import { moveNumber } from "../core/tree";

interface Props {
  tree: ChapterTree;
  currentId: string;
  showComments: boolean;
  onSelect: (nodeId: string) => void;
}

export function nagClass(nag?: string): string {
  switch (nag) {
    case "!": return "nag-good";
    case "!?": return "nag-interesting";
    case "?!": return "nag-dubious";
    case "?": return "nag-mistake";
    case "??": return "nag-blunder";
    default: return "";
  }
}

/** A trap line's key moves: the opponent's mistake and the punishing replies carry a NAG. */
export function isTrapKey(node: TreeNode): boolean {
  return node.trap && !!node.nag;
}

export function MoveTree({ tree, currentId, showComments, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(".move.current");
    if (el && box.current) {
      const top = el.offsetTop - box.current.offsetTop;
      if (top < box.current.scrollTop || top > box.current.scrollTop + box.current.clientHeight - 30) {
        box.current.scrollTop = top - box.current.clientHeight / 3;
      }
    }
  }, [currentId]);

  const move = (node: TreeNode, withNumber: boolean): ReactNode => {
    const cls = ["move", nagClass(node.nag), node.avoid ? "avoid" : "", node.id === currentId ? "current" : ""]
      .filter(Boolean)
      .join(" ");
    return (
      <span key={node.id} className={cls} onClick={() => onSelect(node.id)} title={node.comment}>
        {(withNumber || node.ply % 2 === 1) && <span className="num">{moveNumber(node.ply)}</span>}
        {node.san}
        {node.nag && <span className="nag">{node.nag}</span>}
        {isTrapKey(node) && <span className="trap-mark" title="Tuzak hattının kilit hamlesi">◎</span>}
      </span>
    );
  };

  const comment = (node: TreeNode): ReactNode =>
    showComments && node.comment ? (
      <span key={`${node.id}#c`} className="tree-comment">
        {node.comment}
      </span>
    ) : null;

  /** Moves after `startId`, following the first child; alternatives open as indented variations. */
  const continuation = (startId: string): ReactNode[] => {
    const out: ReactNode[] = [];
    let node = tree.nodes.get(startId)!;
    let forceNumber = true;
    while (node.children.length) {
      const [mainId, ...altIds] = node.children;
      const main = tree.nodes.get(mainId)!;
      out.push(move(main, forceNumber));
      const c = comment(main);
      if (c) out.push(c);
      forceNumber = !!c;
      if (altIds.length) {
        out.push(
          <div key={`${main.id}#v`} className="variations">
            {altIds.map((id) => {
              const alt = tree.nodes.get(id)!;
              return (
                <div key={id} className={`variation${alt.avoid ? " avoid-line" : ""}`}>
                  <span className="paren">(</span>
                  {move(alt, true)}
                  {comment(alt)}
                  {continuation(id)}
                  <span className="paren">)</span>
                </div>
              );
            })}
          </div>,
        );
        forceNumber = true;
      }
      node = main;
    }
    return out;
  };

  return (
    <div className="move-tree" ref={box}>
      {continuation(tree.rootId)}
    </div>
  );
}
