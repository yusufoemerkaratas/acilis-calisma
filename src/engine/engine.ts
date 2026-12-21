import { Chess } from "chess.js";

export interface EngineLine {
  multipv: number;
  depth: number;
  /** Score from White's point of view. */
  cp?: number;
  mate?: number;
  uci: string[];
  san: string[];
}

export interface EngineState {
  fen: string;
  depth: number;
  lines: EngineLine[];
  error?: string;
}

type Listener = (s: EngineState) => void;

const ENGINE_URL = `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`;

/**
 * One Stockfish worker for the whole app. A new position stops the running search and
 * starts after the engine reports "bestmove", so old output never mixes with new.
 */
class Engine {
  private worker: Worker | null = null;
  private ready = false;
  private searching = false;
  private pending: { fen: string; depth: number } | null = null;
  private current: { fen: string; depth: number; whiteToMove: boolean } | null = null;
  private lines = new Map<number, EngineLine>();
  private listener: Listener | null = null;

  private start() {
    if (this.worker) return;
    try {
      this.worker = new Worker(ENGINE_URL);
    } catch (e) {
      this.listener?.({ fen: "", depth: 0, lines: [], error: String(e) });
      return;
    }
    this.worker.onmessage = (e) => this.onLine(String(e.data));
    this.worker.onerror = () => this.listener?.({ fen: this.current?.fen ?? "", depth: 0, lines: [], error: "Motor yüklenemedi." });
    this.send("uci");
    this.send("setoption name MultiPV value 3");
    this.send("isready");
  }

  private send(cmd: string) {
    this.worker?.postMessage(cmd);
  }

  analyse(fen: string, depth: number, listener: Listener) {
    this.listener = listener;
    this.start();
    this.pending = { fen, depth };
    if (this.searching) this.send("stop");
    else this.next();
  }

  stop() {
    this.pending = null;
    this.listener = null;
    if (this.searching) this.send("stop");
  }

  private next() {
    if (!this.ready || !this.pending) return;
    const { fen, depth } = this.pending;
    this.pending = null;
    const chess = new Chess(fen);
    if (chess.isGameOver()) {
      this.listener?.({ fen, depth: 0, lines: [] });
      return;
    }
    this.current = { fen, depth, whiteToMove: chess.turn() === "w" };
    this.lines.clear();
    this.searching = true;
    this.send(`position fen ${fen}`);
    this.send(`go depth ${depth}`);
  }

  private onLine(line: string) {
    if (line === "readyok") {
      this.ready = true;
      this.next();
      return;
    }
    if (line.startsWith("bestmove")) {
      this.searching = false;
      this.next();
      return;
    }
    if (!line.startsWith("info") || !this.current || this.pending) return;
    const m = line.match(/ depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)/);
    if (!m) return;
    const sign = this.current.whiteToMove ? 1 : -1;
    const uci = m[5].trim().split(" ");
    const entry: EngineLine = {
      multipv: Number(m[2]),
      depth: Number(m[1]),
      uci,
      san: toSan(this.current.fen, uci.slice(0, 10)),
      ...(m[3] === "cp" ? { cp: sign * Number(m[4]) } : { mate: sign * Number(m[4]) }),
    };
    this.lines.set(entry.multipv, entry);
    const lines = [...this.lines.values()].sort((a, b) => a.multipv - b.multipv);
    this.listener?.({ fen: this.current.fen, depth: lines[0]?.depth ?? 0, lines });
  }
}

export function toSan(fen: string, uci: string[]): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const u of uci) {
    try {
      out.push(chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    } catch {
      break;
    }
  }
  return out;
}

export const engine = new Engine();

/** "+0,6", "−1,2" or "#3" in Turkish notation. */
export function formatScore(line?: Pick<EngineLine, "cp" | "mate">): string {
  if (!line) return "…";
  if (line.mate !== undefined) return `#${line.mate < 0 ? "−" : ""}${Math.abs(line.mate)}`;
  const v = (line.cp ?? 0) / 100;
  const s = Math.abs(v).toFixed(1).replace(".", ",");
  return v > 0.04 ? `+${s}` : v < -0.04 ? `−${s}` : "0,0";
}

/** White's share of the eval bar, 0–100. */
export function whiteShare(line?: Pick<EngineLine, "cp" | "mate">): number {
  if (!line) return 50;
  if (line.mate !== undefined) return line.mate > 0 ? 100 : 0;
  const cp = line.cp ?? 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.004 * cp)) - 1);
}
