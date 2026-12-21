// Copies the single-threaded lite Stockfish build next to the app (public/stockfish/).
import { copyFileSync, mkdirSync } from "node:fs";

const name = "stockfish-19-lite-single";
mkdirSync("public/stockfish", { recursive: true });
for (const ext of [".js", ".wasm"]) {
  copyFileSync(`node_modules/stockfish/bin/${name}${ext}`, `public/stockfish/${name}${ext}`);
}
