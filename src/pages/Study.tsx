import { useEffect, useMemo, useState } from "react";
import type { DrawShape } from "chessground/draw";
import type { Key } from "chessground/types";
import { book } from "../book";
import { Board, type Color } from "../components/Board";
import { MoveTree, nagClass } from "../components/MoveTree";
import { childrenOf, lineEnd, playMove, positionOf, type Cursor } from "../core/cursor";
import { fenKey, moveNumber, type ChapterTree } from "../core/tree";
import { href } from "../router";
import { useSettings } from "../store/settings";
import { ChapterCharacter, LineIdea } from "../components/Explanation";
import { EngineLines, EvalBar } from "../components/EnginePanel";
import { useEngine } from "../engine/useEngine";
import { toSan } from "../engine/engine";
import { playMoveSound } from "../audio/sounds";

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
}

export function Study({ chapterId, startNode }: { chapterId: string; startNode?: string }) {
  const tree = book.trees.get(chapterId);
  if (!tree) return <p className="page-msg">Bölüm bulunamadı: {chapterId}</p>;
  return <StudyView key={chapterId} tree={tree} startNode={startNode} />;
}

function StudyView({ tree, startNode }: { tree: ChapterTree; startNode?: string }) {
  const chapter = tree.chapter;
  const settings = useSettings();
  const [cursor, setCursor] = useState<Cursor>({
    nodeId: startNode && tree.nodes.has(startNode) ? startNode : tree.rootId,
    extra: [],
    extraIndex: 0,
  });
  const [selected, setSelected] = useState(0);
  const [orientation, setOrientation] = useState<Color>(chapter.side);
  const [openIdeas, setOpenIdeas] = useState(false);
  const [openMistakes, setOpenMistakes] = useState(false);

  const node = tree.nodes.get(cursor.nodeId)!;
  const pos = positionOf(tree, cursor);
  const kids = pos.offBook ? [] : childrenOf(tree, node);
  const selectedIndex = Math.min(selected, Math.max(kids.length - 1, 0));

  const goTo = (nodeId: string) => {
    setCursor({ nodeId, extra: [], extraIndex: 0 });
    setSelected(0);
  };

  // Off-book play may transpose back into a book position of this chapter.
  const transposed = useMemo(() => {
    if (!pos.offBook) return null;
    return tree.byFen.get(fenKey(pos.fen))?.[0] ?? null;
  }, [pos.offBook, pos.fen, tree]);

  const actions = {
    back() {
      if (cursor.extraIndex > 0) setCursor({ ...cursor, extraIndex: cursor.extraIndex - 1 });
      else if (node.parentId !== null) goTo(node.parentId);
    },
    forward() {
      if (cursor.extraIndex < cursor.extra.length) {
        setCursor({ ...cursor, extraIndex: cursor.extraIndex + 1 });
        playMoveSound(cursor.extra[cursor.extraIndex]);
      } else if (cursor.extra.length === 0 && kids.length) {
        const next = kids[selectedIndex];
        goTo(next.id);
        playMoveSound(next.san);
      }
    },
    first: () => goTo(tree.rootId),
    last() {
      if (cursor.extra.length) setCursor({ ...cursor, extraIndex: cursor.extra.length });
      else goTo(kids.length ? lineEnd(tree, kids[selectedIndex].id) : node.id);
    },
    up: () => kids.length && setSelected((selectedIndex - 1 + kids.length) % kids.length),
    down: () => kids.length && setSelected((selectedIndex + 1) % kids.length),
    flip: () => setOrientation((o) => (o === "white" ? "black" : "white")),
    engine: () => settings.update({ engineOn: !settings.engineOn }),
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const map: Record<string, () => void> = {
        ArrowLeft: actions.back,
        ArrowRight: actions.forward,
        ArrowUp: actions.up,
        ArrowDown: actions.down,
        Home: actions.first,
        End: actions.last,
        f: actions.flip,
        e: actions.engine,
      };
      const fn = map[e.key];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onMove = (from: string, to: string, promotion?: string) => {
    const r = playMove(tree, cursor, from, to, promotion);
    if (!r) return;
    playMoveSound(r.san);
    setCursor(r.cursor);
    setSelected(0);
  };

  const shapes: DrawShape[] = [];
  if (settings.arrows) {
    kids.forEach((k, i) => {
      const isSelected = i === selectedIndex;
      shapes.push({
        orig: k.from as Key,
        dest: k.to as Key,
        brush: k.avoid ? "red" : isSelected ? "green" : "blue",
        modifiers: { lineWidth: isSelected ? 12 : 6 },
      });
    });
  }

  const engineState = useEngine(pos.fen, settings.engineOn, settings.engineDepth);

  /** Shows an engine line on the board as off-book moves; → steps through it. */
  const preview = (uci: string[]) => {
    const san = toSan(pos.fen, uci);
    if (!san.length) return;
    const extra = [...cursor.extra.slice(0, cursor.extraIndex), ...san];
    setCursor({ nodeId: cursor.nodeId, extra, extraIndex: cursor.extraIndex + 1 });
  };

  const ownerTitle = (lineId: string) => book.lines.get(lineId)?.title ?? "";

  return (
    <div className="study-layout">
      <div className="board-col">
        <div className="board-and-eval">
          <EvalBar state={engineState} orientation={orientation} enabled={settings.engineOn} />
          <Board
            fen={pos.fen}
            orientation={orientation}
            lastMove={pos.lastMove}
            movable="both"
            onMove={onMove}
            shapes={shapes}
          />
        </div>
        <div className="board-controls">
          <button onClick={actions.first} title="Başa (Home)">«</button>
          <button onClick={actions.back} title="Geri (←)">◀</button>
          <button onClick={actions.forward} title="İleri (→)">▶</button>
          <button onClick={actions.last} title="Sona (End)">»</button>
          <button onClick={actions.flip} title="Tahtayı çevir (f)">⇅</button>
          <button onClick={actions.engine} title="Motor (e)" className={settings.engineOn ? "on" : ""}>⚙</button>
        </div>
      </div>

      <aside className="panel">
        <header className="panel-head">
          <h2>{chapter.title}</h2>
          <div className="panel-links">
            <a href={href.drill(chapter.id)}>Antrenman</a>
            <a href={href.traps(chapter.id)}>Tuzaklar</a>
          </div>
          <details open={openIdeas} onToggle={(e) => setOpenIdeas(e.currentTarget.open)}>
            <summary>Ana fikirler</summary>
            <ul>{chapter.ideas.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
          <details open={openMistakes} onToggle={(e) => setOpenMistakes(e.currentTarget.open)}>
            <summary>Sık yapılan hatalar</summary>
            <ul>{chapter.mistakes.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
        </header>

        <EngineLines
          state={engineState}
          enabled={settings.engineOn}
          onToggle={actions.engine}
          onPreview={preview}
          depthGoal={settings.engineDepth}
        />

        <section className="tree-box">
          <div className="tree-toolbar">
            <label>
              <input
                type="checkbox"
                checked={settings.treeComments}
                onChange={(e) => settings.update({ treeComments: e.target.checked })}
              />
              Yorumları ağaçta göster
            </label>
          </div>
          <MoveTree
            tree={tree}
            currentId={pos.offBook ? "" : node.id}
            showComments={settings.treeComments}
            onSelect={goTo}
          />
        </section>

        <section className="comment-box">
          {pos.offBook ? (
            <>
              <div className="badge off-book">Kitap dışı</div>
              <p className="muted">
                Son kitap hamlesinden sonra {cursor.extraIndex} hamle oynandı ({cursor.extra.slice(0, cursor.extraIndex).join(" ")}).
              </p>
              <div className="row">
                <button className="primary" onClick={() => goTo(node.id)}>Kitaba dön</button>
                {transposed !== null && (
                  <button onClick={() => goTo(transposed)}>Bu pozisyon kitapta: oraya git</button>
                )}
              </div>
            </>
          ) : node.id === tree.rootId ? (
            <p className="comment-text">{chapter.summary}</p>
          ) : (
            <>
              <div className="comment-move">
                <span className={nagClass(node.nag)}>
                  {moveNumber(node.ply)} {node.san}
                  {node.nag}
                </span>
                <span className="muted small"> · {ownerTitle(node.ownerLine)}</span>
                {node.trap && <span className="tag trap">tuzak</span>}
                {node.avoid && <span className="tag avoid">kaçınılacak</span>}
              </div>
              <p className="comment-text">{node.comment}</p>
            </>
          )}
        </section>

        {node.id === tree.rootId ? (
          <ChapterCharacter chapterId={chapter.id} />
        ) : (
          <LineIdea lineId={node.ownerLine} title={ownerTitle(node.ownerLine)} />
        )}

        {kids.length > 0 && (
          <section className="continuations">
            <h3>Buradan devam</h3>
            {kids.map((k, i) => (
              <button
                key={k.id}
                className={`cont${i === selectedIndex ? " selected" : ""}${k.avoid ? " avoid" : ""}`}
                onClick={() => goTo(k.id)}
                onMouseEnter={() => setSelected(i)}
              >
                <span className={`cont-san ${nagClass(k.nag)}`}>
                  {moveNumber(k.ply)} {k.san}
                  {k.nag}
                </span>
                <span className="cont-line">{ownerTitle(k.ownerLine)}</span>
                {k.trap && <span className="tag trap">tuzak</span>}
                {k.avoid && <span className="tag avoid">kaçınılacak</span>}
              </button>
            ))}
          </section>
        )}

        <section className="line-list">
          <h3>Hatlar ({tree.lines.length})</h3>
          <ul>
            {tree.lines.map((l) => {
              const end = tree.linePath.get(l.id)!.at(-1)!;
              const active = !pos.offBook && tree.nodes.get(node.id)!.lineIds.includes(l.id);
              return (
                <li key={l.id}>
                  <button className={`line-item${active ? " active" : ""}`} onClick={() => goTo(end)}>
                    {l.title}
                    {l.trap && <span className="tag trap">tuzak</span>}
                    {l.avoid && <span className="tag avoid">kaçınılacak</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
    </div>
  );
}
