import { book } from "../book";
import { href } from "../router";

function KingIcon({ side }: { side: "white" | "black" }) {
  return (
    <span className={`king-icon ${side}`} title={side === "white" ? "Beyaz ile" : "Siyah ile"}>
      {side === "white" ? "♔" : "♚"}
    </span>
  );
}

export function Home() {
  return (
    <div className="home">
      <div className="chapters">
        {book.chapters.map((c) => {
          const tree = book.trees.get(c.id)!;
          const traps = tree.lines.filter((l) => l.trap).length;
          return (
            <article key={c.id} className="chapter-card">
              <h2>
                <KingIcon side={c.side} /> {c.title}
              </h2>
              <p className="summary">{c.summary}</p>
              <p className="muted small">
                {tree.lines.length} hat · {traps} tuzak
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
