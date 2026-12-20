import { createElement, useEffect, useRef, useState } from "react";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { DrawShape } from "chessground/draw";
import type { Key } from "chessground/types";
import { Chess, type Square } from "chess.js";
import { useSettings } from "../store/settings";

export type Color = "white" | "black";

export interface BoardProps {
  fen: string;
  orientation: Color;
  lastMove?: [string, string];
  /** Which side the user may move; "none" for a view-only board. */
  movable: Color | "both" | "none";
  onMove?: (from: string, to: string, promotion?: string) => void;
  shapes?: DrawShape[];
  /** Square → CSS class (e.g. "good", "bad", "hint"). */
  highlights?: Record<string, string>;
}

function legalDests(chess: Chess): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from as Key);
    if (list) list.push(m.to as Key);
    else dests.set(m.from as Key, [m.to as Key]);
  }
  return dests;
}

const PROMO = [
  { role: "q", name: "queen" },
  { role: "n", name: "knight" },
  { role: "r", name: "rook" },
  { role: "b", name: "bishop" },
];

export function Board(props: BoardProps) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const coordinates = useSettings((s) => s.coordinates);
  const [promotion, setPromotion] = useState<{ from: string; to: string; color: Color } | null>(null);

  const sync = () => {
    const p = propsRef.current;
    const cg = api.current;
    if (!cg) return;
    const chess = new Chess(p.fen);
    const turn: Color = chess.turn() === "w" ? "white" : "black";
    const canMove = p.movable === "both" || p.movable === turn;
    cg.set({
      fen: p.fen,
      orientation: p.orientation,
      turnColor: turn,
      check: chess.inCheck() ? turn : false,
      lastMove: p.lastMove as Key[] | undefined,
      movable: {
        color: canMove ? turn : undefined,
        dests: canMove ? legalDests(chess) : new Map(),
      },
      highlight: {
        custom: new Map(Object.entries(p.highlights ?? {}) as [Key, string][]),
      },
    });
    cg.setAutoShapes(p.shapes ?? []);
  };

  useEffect(() => {
    if (!el.current) return;
    api.current = Chessground(el.current, {
      coordinates,
      animation: { enabled: true, duration: 180 },
      movable: {
        free: false,
        showDests: true,
        events: {
          after: (orig, dest) => {
            const p = propsRef.current;
            const chess = new Chess(p.fen);
            const piece = chess.get(orig as Square);
            if (piece?.type === "p" && (dest[1] === "8" || dest[1] === "1")) {
              setPromotion({ from: orig, to: dest, color: piece.color === "w" ? "white" : "black" });
              return;
            }
            p.onMove?.(orig, dest);
            // If the parent rejected the move the FEN stays the same: put the board back.
            requestAnimationFrame(sync);
          },
        },
      },
      premovable: { enabled: false },
      drawable: { enabled: true, eraseOnClick: true },
    });
    sync();
    return () => api.current?.destroy();
    // The board is created once; coordinates need a rebuild, so they are a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coordinates]);

  useEffect(sync);

  const choose = (role?: string) => {
    const pending = promotion;
    setPromotion(null);
    if (pending && role) propsRef.current.onMove?.(pending.from, pending.to, role);
    requestAnimationFrame(sync);
  };

  return (
    <div className="board-box">
      <div ref={el} className="cg-wrap-holder" />
      {promotion && (
        <div className="promotion" onClick={() => choose()}>
          <div className="promotion-pieces" onClick={(e) => e.stopPropagation()}>
            {PROMO.map((p) => (
              <button key={p.role} className="promotion-piece" onClick={() => choose(p.role)} aria-label={p.name}>
                {createElement("piece", { className: `${p.name} ${promotion.color}` })}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
