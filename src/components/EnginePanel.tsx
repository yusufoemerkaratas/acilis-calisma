import { formatScore, whiteShare, type EngineState } from "../engine/engine";
import { moveNumber } from "../core/tree";
import { Chess } from "chess.js";

export function EvalBar({ state, orientation, enabled }: { state: EngineState | null; orientation: "white" | "black"; enabled: boolean }) {
  const best = state?.lines[0];
  const white = enabled ? whiteShare(best) : 50;
  return (
    <div className={`eval-bar ${orientation}${enabled ? "" : " off"}`} title={enabled ? formatScore(best) : "Motor kapalı"}>
      <div className="eval-white" style={{ height: `${white}%` }} />
      {enabled && <span className="eval-text">{formatScore(best)}</span>}
    </div>
  );
}

interface PanelProps {
  state: EngineState | null;
  enabled: boolean;
  onToggle: () => void;
  onPreview: (uci: string[]) => void;
  depthGoal: number;
}

export function EngineLines({ state, enabled, onToggle, onPreview, depthGoal }: PanelProps) {
  const ply = state ? plyOf(state.fen) : 0;
  return (
    <section className="engine-box">
      <div className="engine-head">
        <label className="switch">
          <input type="checkbox" checked={enabled} onChange={onToggle} /> Stockfish (e)
        </label>
        {enabled && <span className="muted small">derinlik {state?.depth ?? 0}/{depthGoal}</span>}
      </div>
      {enabled && state?.error && <p className="muted">{state.error}</p>}
      {enabled && !state?.error &&
        (state?.lines.length ? (
          state.lines.map((l) => (
            <button key={l.multipv} className="engine-line" onClick={() => onPreview(l.uci)} title="Tahtada önizle">
              <span className="engine-score">{formatScore(l)}</span>
              <span className="engine-pv">{pvText(l.san, ply)}</span>
            </button>
          ))
        ) : (
          <p className="muted small">Hesaplanıyor…</p>
        ))}
    </section>
  );
}

function plyOf(fen: string): number {
  const c = new Chess(fen);
  const parts = fen.split(" ");
  return (Number(parts[5]) - 1) * 2 + (c.turn() === "w" ? 0 : 1);
}

function pvText(san: string[], ply: number): string {
  return san
    .map((s, i) => {
      const p = ply + i + 1;
      return i === 0 || p % 2 === 1 ? `${moveNumber(p)} ${s}` : s;
    })
    .join(" ");
}
