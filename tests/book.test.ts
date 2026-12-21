import { describe, expect, it } from "vitest";
import data from "../src/data/repertuvar.json";
import type { Repertoire } from "../src/core/types";
import { validateRepertoire } from "../src/core/validate";
import { buildBook, findByFen } from "../src/core/tree";

const rep = data as Repertoire;

describe("repertuvar doğrulama", () => {
  it("4 bölüm ve 48 hat hatasız yüklenir", () => {
    const { errors, paths } = validateRepertoire(rep);
    expect(errors).toEqual([]);
    expect(rep.chapters).toHaveLength(4);
    expect(rep.lines).toHaveLength(48);
    expect(paths.size).toBe(48);
  });

  it("yasal olmayan hamleyi ve aşan fromPly'ı yakalar, diğer hatlar çalışır", () => {
    const broken: Repertoire = {
      chapters: rep.chapters,
      lines: [
        ...rep.lines,
        { id: "bozuk", chapter: "albin", title: "x", parent: "albin-govde", fromPly: 6, moves: [{ san: "Ke3", comment: "" }] },
        { id: "uzun", chapter: "albin", title: "x", parent: "albin-a3-4", fromPly: 99, moves: [{ san: "e4", comment: "" }] },
        { id: "ayni", chapter: "albin", title: "x", parent: "albin-govde", fromPly: 5, moves: [{ san: "d4", comment: "" }] },
        { id: "cocuk", chapter: "albin", title: "x", parent: "bozuk", fromPly: 1, moves: [{ san: "e5", comment: "" }] },
      ],
    };
    const book = buildBook(broken);
    expect(book.errors.map((e) => e.lineId).sort()).toEqual(["ayni", "bozuk", "cocuk", "uzun"]);
    expect(book.lines.size).toBe(48);
  });
});

describe("ek bölümler", () => {
  it("ek bölümler hatasız yüklenir", async () => {
    const { book } = await import("../src/book");
    expect(book.errors).toEqual([]);
    expect(book.trees.get("evans")!.lines).toHaveLength(12);
    expect(book.trees.get("traxler")!.lines).toHaveLength(10);
    for (const id of ["vienna", "scotch-gambit", "scotch", "london"]) expect(book.trees.get(id)!.lines.length).toBeGreaterThan(5);
  });
});

describe("ağaç", () => {
  const book = buildBook(rep);

  it("4.c3 sonrası çocuklar d6, Nf6, Qe7, Bb6", () => {
    const tree = book.trees.get("italyan-c3d4")!;
    const node = tree.nodes.get("e4 e5 Nf3 Nc6 Bc4 Bc5 c3")!;
    expect(node.children.map((id) => tree.nodes.get(id)!.san)).toEqual(["d6", "Nf6", "Qe7", "Bb6"]);
  });

  it("yorum, düğümü ilk tanımlayan hattan gelir", () => {
    const tree = book.trees.get("italyan-c3d4")!;
    const c3 = tree.nodes.get("e4 e5 Nf3 Nc6 Bc4 Bc5 c3")!;
    expect(c3.ownerLine).toBe("ital-govde");
    expect(c3.lineIds).toContain("ital-bb6");
  });

  it("avoid hamleler çocuk listesinin sonundadır", () => {
    const tree = book.trees.get("iki-at-ng5")!;
    const nb4 = tree.nodes.get(tree.linePath.get("ng5-fried")![15])!;
    expect(nb4.children.map((id) => tree.nodes.get(id)!.san)).toEqual(["O-O", "a3"]);
    expect(tree.nodes.get(nb4.children[1])!.avoid).toBe(true);
  });

  it("devam eden hat (mat hattı) ebeveynin son düğümüne bağlanır", () => {
    const tree = book.trees.get("italyan-c3d4")!;
    const parentEnd = tree.linePath.get("ital-d6-bb4")!.at(-1)!;
    const matFirst = tree.linePath.get("ital-d6-bb4-mat")![25];
    expect(tree.nodes.get(matFirst)!.parentId).toBe(parentEnd);
  });

  it("FEN ile kitap pozisyonu bulunur", () => {
    const tree = book.trees.get("albin")!;
    const node = tree.nodes.get("d4 d5 c4 e5 dxe5 d4")!;
    const hits = findByFen(book, node.fen);
    expect(hits).toContainEqual({ chapterId: "albin", nodeId: node.id });
  });
});

describe("açıklamalar", () => {
  it("her bölüm ve her hat için açıklama var, fazlası yok", async () => {
    const { explanations } = await import("../src/explanations");
    const { repertoire } = await import("../src/book");
    expect(Object.keys(explanations.chapters).sort()).toEqual(repertoire.chapters.map((c) => c.id).sort());
    expect(Object.keys(explanations.lines).sort()).toEqual(repertoire.lines.map((l) => l.id).sort());
    for (const e of Object.values(explanations.lines)) {
      expect(e.fikir && e.neden && e.dikkat).toBeTruthy();
    }
  });
});
