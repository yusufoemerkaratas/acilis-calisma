import { useEffect, useRef, useState } from "react";
import type { DrawShape } from "chessground/draw";
import type { Key } from "chessground/types";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { nagClass } from "./MoveTree";
import { LineIdea } from "./Explanation";
import type { ChapterTree, TreeNode } from "../core/tree";
import { moveNumber } from "../core/tree";
import { creditedLines, expectedMoves, isForbidden, isUserTurn, pickOpponentMove } from "../core/drill";
import { book } from "../book";
import { useSettings } from "../store/settings";
import { learnedLine } from "../store/progress";
import { playMoveSound, sounds } from "../audio/sounds";

export interface TrainerResult {
  perfect: boolean;
  correct: number;
  wrong: number;
  lines: string[];
}

interface Props {
  tree: ChapterTree;
  /** Follow one line only; without it the opponent picks among all book replies. */
  lineId?: string;
  startNodeId?: string;
  /** Show every comment of the line at the end (trap mode). */
  showLineComments?: boolean;
  onFinish?: (r: TrainerResult) => void;
  /** Buttons shown in the end summary. */
  endActions: (restart: () => void) => React.ReactNode;
}

interface Mistake {
  ply: number;
  expected: string;
  played: string[];
}

type Feedback = { kind: "good" | "bad" | "avoid" | "info"; text: string; comment?: string } | null;

export function Trainer({ tree, lineId, startNodeId, showLineComments, onFinish, endActions }: Props) {
  const side = tree.chapter.side;
  const settings = useSettings();
  const start = startNodeId ?? tree.rootId;
  const [run, setRun] = useState(0);
  const [nodeId, setNodeId] = useState(start);
  const [wrongHere, setWrongHere] = useState(0);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [myComment, setMyComment] = useState<TreeNode | null>(null);
  const [flash, setFlash] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const finished = useRef(false);

  const node = tree.nodes.get(nodeId)!;
  const linePath = lineId ? tree.linePath.get(lineId)! : null;
  const userTurn = isUserTurn(node, side);

  /** The book moves accepted at this node (in line mode only the line's move). */
  const targets = (): TreeNode[] => {
    if (linePath) {
      const next = linePath[node.ply];
      if (!next) return [];
      const n = tree.nodes.get(next)!;
      return isForbidden(n) ? [] : [n];
    }
    return expectedMoves(tree, node);
  };

  const restart = () => {
    finished.current = false;
    setRun((r) => r + 1);
    setNodeId(start);
    setWrongHere(0);
    setMistakes([]);
    setCorrect(0);
    setFeedback(null);
    setMyComment(null);
    setFlash({});
    setDone(false);
  };

  useEffect(restart, [tree, lineId, startNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setDone(true);
    const lines = lineId ? [lineId] : creditedLines(tree, node);
    onFinish?.({ perfect: mistakes.length === 0, correct, wrong: mistakes.reduce((a, m) => a + m.played.length, 0), lines });
  };

  // Opponent replies, or the drill ends when nothing is left to play.
  useEffect(() => {
    if (done) return;
    if (userTurn) {
      if (targets().length === 0) finish();
      return;
    }
    let next: TreeNode | null;
    if (linePath) {
      const id = linePath[node.ply];
      next = id ? tree.nodes.get(id)! : null;
    } else {
      next = pickOpponentMove(tree, node, learnedLine);
    }
    if (!next) {
      finish();
      return;
    }
    const delay = node.id === start && node.ply > 0 ? 400 : settings.opponentDelayMs;
    const t = setTimeout(() => {
      setNodeId(next!.id);
      playMoveSound(next!.san);
    }, delay);
    return () => clearTimeout(t);
  }, [nodeId, done, run]); // eslint-disable-line react-hooks/exhaustive-deps

  // The comment on the user's move stays for the configured time (0 = until the next move).
  useEffect(() => {
    if (!myComment || settings.commentSeconds === 0) return;
    const t = setTimeout(() => setMyComment(null), settings.commentSeconds * 1000);
    return () => clearTimeout(t);
  }, [myComment, settings.commentSeconds]);

  const flashSquare = (sq: string, cls: string) => {
    setFlash({ [sq]: cls });
    setTimeout(() => setFlash({}), 700);
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (done || !userTurn) return;
    let san: string;
    try {
      san = new Chess(node.fen).move({ from, to, promotion: promotion ?? "q" }).san;
    } catch {
      return;
    }
    const goal = targets();
    const hit = goal.find((n) => n.san === san);
    const child = node.children.map((id) => tree.nodes.get(id)!).find((n) => n.san === san);
    if (hit) {
      if (wrongHere === 0) setCorrect((c) => c + 1);
      sounds.correct();
      flashSquare(to, "good");
      setFeedback({ kind: "good", text: "Doğru!" });
      setMyComment(hit);
      setWrongHere(0);
      setNodeId(hit.id);
      return;
    }
    if (child && !isForbidden(child)) {
      // A valid book move, but another line's: no penalty in line mode.
      setFeedback({ kind: "info", text: `${san} kitapta var ama bu hatta değil. Bu hattın hamlesini bul.` });
      return;
    }
    sounds.wrong();
    flashSquare(to, "bad");
    const count = wrongHere + 1;
    setWrongHere(count);
    setMistakes((ms) => {
      const last = ms.at(-1);
      if (last && last.ply === node.ply + 1) return [...ms.slice(0, -1), { ...last, played: [...last.played, san] }];
      return [...ms, { ply: node.ply + 1, expected: goal.map((g) => g.san).join(" / "), played: [san] }];
    });
    if (child) {
      setFeedback({ kind: "avoid", text: `${san}${child.nag ?? ""}: bu hamle kaçınılacak hamle olarak işaretli.`, comment: child.comment });
    } else {
      setFeedback({ kind: "bad", text: count >= 3 ? "Yanlış. Doğru hamle okla gösteriliyor." : count === 2 ? "Yanlış. İpucu: oynayacak taşın karesi işaretli." : "Yanlış, tekrar dene." });
    }
  };

  const goal = !done && userTurn ? targets() : [];
  const highlights: Record<string, string> = { ...flash };
  const shapes: DrawShape[] = [];
  if (goal.length && wrongHere >= 2) highlights[goal[0].from] = "hint";
  if (goal.length && wrongHere >= 3) shapes.push({ orig: goal[0].from as Key, dest: goal[0].to as Key, brush: "green" });

  const lastOpp = node.ply > 0 && !isUserTurn(tree.nodes.get(node.parentId!)!, side) ? node : null;
  const status = done ? "Hat bitti" : userTurn ? "Sıra sende: kitap hamlesini bul" : "Rakip düşünüyor…";

  return (
    <div className="study-layout">
      <div className="board-col">
        <div className="board-and-eval">
          <Board
            fen={node.fen}
            orientation={side}
            lastMove={node.from ? [node.from, node.to] : undefined}
            movable={done || !userTurn ? "none" : side}
            onMove={onMove}
            shapes={shapes}
            highlights={highlights}
          />
        </div>
      </div>
      <aside className="panel">
        <header className="panel-head">
          <h2>{tree.chapter.title}</h2>
          <p className="muted small">
            {lineId ? book.lines.get(lineId)?.title : "Tüm hatlar (rakip rastgele seçer)"}
          </p>
          <div className={`trainer-status${userTurn && !done ? " your-turn" : ""}`}>{status}</div>
          <p className="small muted">
            Doğru: {correct} · Yanlış: {mistakes.reduce((a, m) => a + m.played.length, 0)}
          </p>
        </header>

        {!done && (
          <section className="comment-box">
            {feedback && (
              <div className={`feedback ${feedback.kind}`}>
                {feedback.text}
                {feedback.comment && <div className="feedback-comment">{feedback.comment}</div>}
              </div>
            )}
            {myComment && (
              <p className="comment-text">
                <span className={nagClass(myComment.nag)}>{moveNumber(myComment.ply)} {myComment.san}{myComment.nag}</span>{" "}
                {myComment.comment}
              </p>
            )}
            {lastOpp && (
              <p className="muted">
                Rakip: <strong>{moveNumber(lastOpp.ply)} {lastOpp.san}{lastOpp.nag}</strong> — {lastOpp.comment}
              </p>
            )}
          </section>
        )}

        {done && (
          <section className="summary-box">
            <h3>Özet</h3>
            <p className="summary-score">
              {mistakes.length === 0 ? "Hatasız! " : ""}Doğru: {correct} · Yanlış: {mistakes.reduce((a, m) => a + m.played.length, 0)}
            </p>
            {mistakes.length > 0 && (
              <ul className="mistakes">
                {mistakes.map((m) => (
                  <li key={m.ply}>
                    {moveNumber(m.ply)} beklenen <strong>{m.expected}</strong>, oynanan {m.played.join(", ")}
                  </li>
                ))}
              </ul>
            )}
            <div className="row">{endActions(restart)}</div>
          </section>
        )}

        {done && showLineComments && lineId && <LineComments tree={tree} lineId={lineId} />}
        {done && <LineIdea lineId={lineId ?? node.ownerLine} title={book.lines.get(lineId ?? node.ownerLine)?.title ?? ""} />}
      </aside>
    </div>
  );
}

function LineComments({ tree, lineId }: { tree: ChapterTree; lineId: string }) {
  const line = book.lines.get(lineId)!;
  const ids = tree.linePath.get(lineId)!.slice(line.fromPly);
  return (
    <section className="line-comments">
      <h3>Hattın açıklamaları</h3>
      {ids.map((id) => {
        const n = tree.nodes.get(id)!;
        return (
          <p key={id}>
            <strong className={nagClass(n.nag)}>{moveNumber(n.ply)} {n.san}{n.nag}</strong> {n.comment}
          </p>
        );
      })}
    </section>
  );
}
