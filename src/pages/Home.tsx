import { book } from "../book";
import { drillableLines } from "../core/drill";
import { isLearned } from "../core/leitner";
import { href } from "../router";
import { dueLineIds, useProgress } from "../store/progress";

function KingIcon({ side }: { side: "white" | "black" }) {
  return (
    <span className={`king-icon ${side}`} title={side === "white" ? "Beyaz ile" : "Siyah ile"}>
      {side === "white" ? "♔" : "♚"}
    </span>
  );
}

export function Home() {
  const progress = useProgress((s) => s.lines);
  const allDrillable = [...book.trees.values()].flatMap((t) => drillableLines(t).map((l) => l.id));
  const due = dueLineIds(allDrillable, progress);

  return (
    <div className="home">
      <div className="due-box">
        <span>
          Bugün tekrar edilecek: <strong>{due.length} hat</strong>
        </span>
        <a className={`btn primary${due.length ? "" : " disabled"}`} href={href.review()}>Tekrara başla</a>
      </div>
      <div className="chapters">
        {book.chapters.map((c) => {
          const tree = book.trees.get(c.id)!;
          const drillable = drillableLines(tree);
          const learned = drillable.filter((l) => isLearned(progress[l.id])).length;
          const pct = drillable.length ? Math.round((learned / drillable.length) * 100) : 0;
          const traps = tree.lines.filter((l) => l.trap).length;
          return (
            <article key={c.id} className="chapter-card">
              <h2>
                <KingIcon side={c.side} /> {c.title}
              </h2>
              <p className="summary">{c.summary}</p>
              <div className="progress" title={`${learned} / ${drillable.length} hat öğrenildi`}>
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <p className="muted small">
                %{pct} öğrenildi ({learned}/{drillable.length}) · {tree.lines.length} hat · {traps} tuzak
              </p>
              <div className="card-buttons">
                <a className="btn primary" href={href.study(c.id)}>Çalış</a>
                <a className="btn" href={href.drill(c.id)}>Antrenman</a>
                <a className="btn" href={href.traps(c.id)}>Tuzaklar</a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
