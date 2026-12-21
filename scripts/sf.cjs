// Stockfish helper for checking repertoire lines (depth 18+).
// node scripts/sf.cjs top "e4 e5 Nf3 ..."     -> top 3 moves at the end position
// node scripts/sf.cjs check "e4 e5 Nf3 ..."   -> eval of every move vs the best move
// node scripts/sf.cjs batch file.txt          -> one engine for many commands; each line is
//   "top <moves>" or "check <label> <from> <w|b> <moves>"
const { spawn } = require("child_process");
const { Chess } = require("chess.js");
const DEPTH = Number(process.env.DEPTH || 18);

function engine() {
  const path = require("stockfish").findEngine("full");
  const child = spawn(process.execPath, [path], { stdio: "pipe" });
  let buf = "";
  let waiter = null;
  const lines = [];
  child.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const l = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      lines.push(l);
      if (waiter && waiter.test(l)) { const w = waiter; waiter = null; w.resolve(lines.splice(0)); }
    }
  });
  const send = (c) => child.stdin.write(c + "\n");
  const until = (re) => new Promise((resolve) => { waiter = { test: (l) => re.test(l), resolve }; });
  return { send, until, kill: () => child.kill() };
}

function parse(out, fen) {
  const best = {};
  for (const l of out) {
    const m = l.match(/ depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/);
    if (!m || Number(m[1]) < DEPTH) continue;
    best[m[2]] = { depth: +m[1], type: m[3], val: +m[4], pv: m[5].split(" ") };
  }
  const white = new Chess(fen).turn() === "w";
  return Object.values(best).map((b) => {
    const c = new Chess(fen);
    const san = [];
    for (const u of b.pv.slice(0, 8)) {
      try { san.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; }
    }
    const v = white ? b.val : -b.val;
    return { depth: b.depth, score: b.type === "mate" ? `#${v}` : (v / 100).toFixed(2), cp: b.type === "mate" ? Math.sign(v) * 10000 : v, san };
  });
}

async function analyse(e, fen, opts = "") {
  e.send(`position fen ${fen}`);
  e.send(`go depth ${DEPTH}${opts}`);
  return parse(await e.until(/^bestmove/), fen);
}

async function top(e, moves) {
  const c = new Chess();
  for (const m of moves) c.move(m);
  e.send("setoption name MultiPV value 3");
  return analyse(e, c.fen());
}

/** Played move vs the best move; one MultiPV search, plus a searchmoves search only when needed. */
async function check(e, moves, from = 0, only) {
  const c = new Chess();
  const out = [];
  e.send("setoption name MultiPV value 3");
  for (const [i, m] of moves.entries()) {
    const fen = c.fen();
    if (i < from || (only && c.turn() !== only)) { c.move(m); continue; }
    const res = await analyse(e, fen);
    const mv = c.move(m);
    let played = res.find((r) => r.san[0] === mv.san);
    if (!played) {
      e.send("setoption name MultiPV value 1");
      [played] = await analyse(e, fen, ` searchmoves ${mv.from}${mv.to}${mv.promotion ?? ""}`);
      e.send("setoption name MultiPV value 3");
    }
    const best = res[0];
    const loss = Math.abs(best.cp - played.cp);
    const num = Math.ceil(c.history().length / 2) + (c.turn() === "b" ? "." : "...");
    out.push(`${num}${mv.san}`.padEnd(12) + ` ${played.score.padStart(6)}  best ${best.san[0]} ${best.score}  loss ${(loss / 100).toFixed(2)}${loss > 50 ? "  <<<" : ""}`);
  }
  return out;
}

(async () => {
  const [mode, arg = ""] = process.argv.slice(2);
  const e = engine();
  e.send("uci"); await e.until(/^uciok/);
  e.send("setoption name Threads value 4"); e.send("setoption name Hash value 256");
  e.send("isready"); await e.until(/^readyok/);
  const split = (t) => (t.trim() ? t.trim().split(/\s+/) : []);
  if (mode === "top") {
    for (const r of await top(e, split(arg))) console.log(`${r.score.padStart(6)}  d${r.depth}  ${r.san.join(" ")}`);
  } else if (mode === "check") {
    for (const l of await check(e, split(arg), Number(process.env.FROM || 0), process.env.ONLY)) console.log(l);
  } else if (mode === "batch") {
    for (const raw of require("fs").readFileSync(arg, "utf8").split("\n")) {
      const t = raw.trim();
      if (!t || t.startsWith("#")) continue;
      const [cmd, ...rest] = t.split(/\s+/);
      if (cmd === "top") {
        console.log(`== ${rest.join(" ")}`);
        for (const r of await top(e, rest)) console.log(`${r.score.padStart(6)}  d${r.depth}  ${r.san.join(" ")}`);
      } else if (cmd === "check") {
        const [label, from, only, ...moves] = rest;
        console.log(`== ${label} (from ${from}, ${only})`);
        for (const l of await check(e, moves, Number(from), only === "-" ? undefined : only)) console.log(l);
      }
    }
  }
  e.kill();
})();
