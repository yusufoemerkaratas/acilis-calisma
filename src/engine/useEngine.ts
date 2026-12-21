import { useEffect, useState } from "react";
import { engine, type EngineState } from "./engine";

export function useEngine(fen: string, enabled: boolean, depth: number): EngineState | null {
  const [state, setState] = useState<EngineState | null>(null);
  useEffect(() => {
    if (!enabled) {
      engine.stop();
      setState(null);
      return;
    }
    setState(null);
    engine.analyse(fen, depth, (s) => {
      if (s.fen === fen || s.error) setState(s);
    });
    return () => engine.stop();
  }, [fen, enabled, depth]);
  return state;
}
