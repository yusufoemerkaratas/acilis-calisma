import { useMemo } from "react";
import { book } from "../book";
import { Trainer } from "../components/Trainer";
import { drillableLines } from "../core/drill";
import { isDue, isLearned } from "../core/leitner";
import { href } from "../router";
import { useProgress } from "../store/progress";

export function Drill({ chapterId, lineId }: { chapterId: string; lineId?: string }) {
  const tree = book.trees.get(chapterId);
  const progress = useProgress();
  const lines = useMemo(() => (tree ? drillableLines(tree) : []), [tree]);
  if (!tree) return <p className="page-msg">Bölüm bulunamadı: {chapterId}</p>;
  const valid = lineId && lines.some((l) => l.id === lineId) ? lineId : undefined;

  /** Next line: due ones first, then unlearned, in chapter order after the current one. */
  const nextLine = () => {
    const i = lines.findIndex((l) => l.id === valid);
    const order = [...lines.slice(i + 1), ...lines.slice(0, i + 1)];
    const today = new Date();
    const pick =
      order.find((l) => isDue(progress.lines[l.id], today)) ??
      order.find((l) => !isLearned(progress.lines[l.id])) ??
      order[0];
    return pick.id;
  };

  return (
    <div>
      <div className="drill-bar">
        <label>
          Hat:{" "}
          <select value={valid ?? ""} onChange={(e) => (location.hash = href.drill(chapterId, e.target.value || undefined))}>
            <option value="">Tüm hatlar (rakip rastgele seçer)</option>
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {isLearned(progress.lines[l.id]) ? "✓ " : ""}
                {l.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Trainer
        tree={tree}
        lineId={valid}
        onFinish={(r) => progress.record(r.lines, r.perfect)}
        endActions={(restart) => (
          <>
            <button className="primary" onClick={restart}>Tekrar</button>
            <button onClick={() => (valid ? (location.hash = href.drill(chapterId, nextLine())) : restart())}>Sonraki hat</button>
            <a className="btn" href={href.study(chapterId)}>Çalışmaya dön</a>
          </>
        )}
      />
    </div>
  );
}
