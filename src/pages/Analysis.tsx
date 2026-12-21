import { useEffect, useState } from "react";
import { Chess, DEFAULT_POSITION } from "chess.js";
import { book } from "../book";
import { Board, type Color } from "../components/Board";
import { EngineLines, EvalBar } from "../components/EnginePanel";
import { nagClass } from "../components/MoveTree";
import { findByFen, moveNumber } from "../core/tree";
import { toSan } from "../engine/engine";
import { useEngine } from "../engine/useEngine";
import { href } from "../router";
import { useSettings } from "../store/settings";
import { playMoveSound } from "../audio/sounds";

interface Game {
  start: string;
  moves: string[];
  index: number;
}

function replay(g: Game) {
  const c = new Chess(g.start);
  let last: { from: string; to: string } | undefined;
  for (const m of g.moves.slice(0, g.index)) last = c.move(m);
  return { fen: c.fen(), last };
}

export function Analysis({ fen }: { fen?: string }) {
  const settings = useSettings();
  const [game, setGame] = useState<Game>(() => ({ start: validFen(fen) ?? DEFAULT_POSITION, moves: [], index: 0 }));
  const [orientation, setOrientation] = useState<Color>("white");
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const { fen: current, last } = replay(game);
  const engineState = useEngine(current, settings.engineOn, settings.engineDepth);
  const hits = findByFen(book, current);

  const onMove = (from: string, to: string, promotion?: string) => {
    const c = new Chess(current);
    try {
      const m = c.move({ from, to, promotion: promotion ?? "q" });
      playMoveSound(m.san);
      const moves = [...game.moves.slice(0, game.index), m.san];
      setGame({ ...game, moves, index: moves.length });
    } catch {
      // illegal: the board resets itself
    }
  };

  const load = () => {
    setError("");
    const text = input.trim();
    if (!text) return;
    const f = validFen(text);
    if (f) {
      setGame({ start: f, moves: [], index: 0 });
      return;
    }
    try {
      const c = new Chess();
      c.loadPgn(text);
      const moves = c.history();
      const header = c.getHeaders().FEN;
      setGame({ start: header ?? DEFAULT_POSITION, moves, index: moves.length });
    } catch {
      setError("FEN ya da PGN okunamadı.");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "TEXTAREA" || t.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") setGame((g) => ({ ...g, index: Math.max(0, g.index - 1) }));
      else if (e.key === "ArrowRight") setGame((g) => ({ ...g, index: Math.min(g.moves.length, g.index + 1) }));
      else if (e.key === "Home") setGame((g) => ({ ...g, index: 0 }));
      else if (e.key === "End") setGame((g) => ({ ...g, index: g.moves.length }));
      else if (e.key === "f") setOrientation((o) => (o === "white" ? "black" : "white"));
      else if (e.key === "e") settings.update({ engineOn: !settings.engineOn });
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const startPly = (() => {
    const c = new Chess(game.start);
    return (Number(game.start.split(" ")[5]) - 1) * 2 + (c.turn() === "w" ? 0 : 1);
  })();

  return (
    <div className="study-layout">
      <div className="board-col">
        <div className="board-and-eval">
          <EvalBar state={engineState} orientation={orientation} enabled={settings.engineOn} />
          <Board fen={current} orientation={orientation} lastMove={last && [last.from, last.to]} movable="both" onMove={onMove} />
        </div>
        <div className="board-controls">
          <button onClick={() => setGame({ ...game, index: 0 })}>«</button>
          <button onClick={() => setGame({ ...game, index: Math.max(0, game.index - 1) })}>◀</button>
          <button onClick={() => setGame({ ...game, index: Math.min(game.moves.length, game.index + 1) })}>▶</button>
          <button onClick={() => setGame({ ...game, index: game.moves.length })}>»</button>
          <button onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}>⇅</button>
        </div>
      </div>
      <aside className="panel">
        <header className="panel-head">
          <h2>Serbest analiz</h2>
          <textarea
            className="fen-input"
            rows={3}
            placeholder="FEN ya da PGN yapıştır"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <div className="row">
            <button className="primary" onClick={load}>Yükle</button>
            <button onClick={() => setGame({ start: DEFAULT_POSITION, moves: [], index: 0 })}>Başlangıç pozisyonu</button>
          </div>
          {error && <p className="feedback bad">{error}</p>}
          <p className="small muted fen-line">FEN: {current}</p>
        </header>

        <EngineLines
          state={engineState}
          enabled={settings.engineOn}
          onToggle={() => settings.update({ engineOn: !settings.engineOn })}
          onPreview={(uci) => {
            const san = toSan(current, uci);
            const moves = [...game.moves.slice(0, game.index), ...san];
            setGame({ ...game, moves, index: game.index + 1 });
          }}
          depthGoal={settings.engineDepth}
        />

        <section className="comment-box">
          {hits.length === 0 ? (
            <div className="badge off-book">Bu pozisyon kitapta yok</div>
          ) : (
            hits.map(({ chapterId, nodeId }) => {
              const tree = book.trees.get(chapterId)!;
              const node = tree.nodes.get(nodeId)!;
              return (
                <div key={chapterId + nodeId} className="book-hit">
                  <div className="badge in-book">Kitapta: {tree.chapter.title}</div>
                  {node.ply > 0 && (
                    <p className="comment-text">
                      <span className={nagClass(node.nag)}>{moveNumber(node.ply)} {node.san}{node.nag}</span> {node.comment}
                    </p>
                  )}
                  {node.children.length > 0 && (
                    <p className="small">
                      Devam:{" "}
                      {node.children.map((id) => {
                        const k = tree.nodes.get(id)!;
                        return (
                          <span key={id} className={`move ${nagClass(k.nag)}${k.avoid ? " avoid" : ""}`}>
                            {k.san}{k.nag}
                          </span>
                        );
                      })}
                    </p>
                  )}
                  <a href={href.study(chapterId, nodeId)}>Bu bölümün Çalışma ekranında aç →</a>
                </div>
              );
            })
          )}
        </section>

        <section className="tree-box">
          <h3>Hamleler</h3>
          <div className="move-tree">
            {game.moves.map((m, i) => (
              <span
                key={i}
                className={`move${i + 1 === game.index ? " current" : ""}`}
                onClick={() => setGame({ ...game, index: i + 1 })}
              >
                {(i === 0 || (startPly + i + 1) % 2 === 1) && <span className="num">{moveNumber(startPly + i + 1)}</span>}
                {m}
              </span>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}

function validFen(text?: string): string | null {
  if (!text) return null;
  try {
    return new Chess(text.trim()).fen();
  } catch {
    return null;
  }
}
