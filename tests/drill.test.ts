import { describe, expect, it } from "vitest";
import { book } from "../src/book";
import { applyResult, dateKey, isDue } from "../src/core/leitner";
import { creditedLines, expectedMoves, isUserTurn, pickOpponentMove, trapStartNode } from "../src/core/drill";


describe("Leitner", () => {
  const today = new Date(2026, 0, 10);
  it("hatasız hat bir kutu yukarı, aralıklar 1-2-4-8-16 gün", () => {
    let p = applyResult(undefined, true, today);
    expect(p.box).toBe(1);
    expect(p.due).toBe("2026-01-11");
    for (const [box, due] of [[2, "2026-01-12"], [3, "2026-01-14"], [4, "2026-01-18"], [5, "2026-01-26"], [5, "2026-01-26"]] as const) {
      p = applyResult(p, true, today);
      expect([p.box, p.due]).toEqual([box, due]);
    }
  });
  it("hatalı hat 1. kutuya iner", () => {
    const p = applyResult({ box: 4, due: "x", lastPlayed: "x", lastPerfect: true }, false, today);
    expect(p.box).toBe(1);
  });
  it("tarihi gelen hat tekrar edilir", () => {
    expect(isDue({ box: 1, due: dateKey(today), lastPlayed: "", lastPerfect: true }, today)).toBe(true);
    expect(isDue(undefined, today)).toBe(false);
  });
});

describe("antrenman", () => {
  it("kaçınılacak ve ?/?!/?? hamleler benden beklenmez", () => {
    const tree = book.trees.get("iki-at-ng5")!;
    const nb4 = tree.nodes.get(tree.linePath.get("ng5-fried")![15])!;
    expect(isUserTurn(nb4, "white")).toBe(true);
    expect(expectedMoves(tree, nb4).map((n) => n.san)).toEqual(["O-O"]);
    const black = book.trees.get("iki-at-siyah")!;
    const afterExd5 = black.nodes.get(black.linePath.get("ia-ng5")![8])!;
    expect(expectedMoves(black, afterExd5).map((n) => n.san)).toEqual(["Na5"]);
  });

  it("rakip hamlesi kaçınılacak dalı seçmez, öğrenilmemiş dal daha olası", () => {
    const tree = book.trees.get("italyan-c3d4")!;
    const c3 = tree.nodes.get("e4 e5 Nf3 Nc6 Bc4 Bc5 c3")!;
    const counts: Record<string, number> = {};
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const learned = (id: string) => id !== "ital-bb6";
    for (let i = 0; i < 3000; i++) {
      const n = pickOpponentMove(tree, c3, learned, rnd)!;
      counts[n.san] = (counts[n.san] ?? 0) + 1;
    }
    expect(counts["Bb6"]).toBeGreaterThan(counts["Qe7"] * 2);
  });

  it("her hat sonuna kadar oynanabilir: kullanıcının hamleleri beklenen hamlelerdir", () => {
    for (const tree of book.trees.values()) {
      for (const line of tree.lines.filter((l) => !l.avoid)) {
        const path = tree.linePath.get(line.id)!;
        let node = tree.nodes.get(tree.rootId)!;
        for (const id of path) {
          const next = tree.nodes.get(id)!;
          if (isUserTurn(node, tree.chapter.side)) {
            expect(expectedMoves(tree, node).map((n) => n.id), `${line.id} ${next.san}`).toContain(id);
          }
          node = next;
        }
        expect(creditedLines(tree, node)).toContain(line.id);
      }
    }
  });

  it("tuzak, rakibin hatasından hemen sonra başlar", () => {
    const tree = book.trees.get("albin")!;
    expect(tree.nodes.get(trapStartNode(tree, "albin-lasker", "black"))!.san).toBe("e3");
    const ital = book.trees.get("italyan-c3d4")!;
    expect(ital.nodes.get(trapStartNode(ital, "ital-d6-bb4", "white"))!.san).toBe("Nc6");
    expect(ital.nodes.get(trapStartNode(ital, "ital-d6-bb4-mat", "white"))!.san).toBe("Bxc6");
    const rx = trapStartNode(tree, "albin-lasker-rxg1", "black");
    expect(tree.nodes.get(rx)!.san).toBe("fxg1=N+");
    const evans = book.trees.get("evans")!;
    expect(evans.nodes.get(trapStartNode(evans, "evans-ba5-nf6", "white"))!.san).toBe("Nf6");
    const traxler = book.trees.get("traxler")!;
    expect(traxler.nodes.get(trapStartNode(traxler, "traxler-ke1", "black"))!.san).toBe("Ke1");
  });
});
