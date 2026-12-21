import { book } from "../book";
import { Trainer } from "../components/Trainer";
import { trapStartNode } from "../core/drill";
import { moveNumber } from "../core/tree";
import { href } from "../router";

export function Traps({ chapterId, lineId }: { chapterId: string; lineId?: string }) {
  const tree = book.trees.get(chapterId);
  if (!tree) return <p className="page-msg">Bölüm bulunamadı: {chapterId}</p>;
  const traps = tree.lines.filter((l) => l.trap);
  const side = tree.chapter.side;

  if (!lineId || !traps.some((l) => l.id === lineId)) {
    return (
      <div className="list-page">
        <h2>{tree.chapter.title}: Tuzaklar</h2>
        {traps.length === 0 && <p className="muted">Bu bölümde tuzak hattı yok.</p>}
        <ul className="trap-list">
          {traps.map((l) => {
            const start = tree.nodes.get(trapStartNode(tree, l.id, side))!;
            return (
              <li key={l.id}>
                <a className="btn trap-item" href={href.traps(chapterId, l.id)}>
                  <strong>{l.title}</strong>
                  <span className="muted small">
                    {start.ply > 0 ? `Başlangıç: ${moveNumber(start.ply)} ${start.san}${start.nag ?? ""} sonrası` : "Baştan"}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const index = traps.findIndex((l) => l.id === lineId);
  const next = traps[(index + 1) % traps.length];
  return (
    <Trainer
      tree={tree}
      lineId={lineId}
      startNodeId={trapStartNode(tree, lineId, side)}
      showLineComments
      endActions={(restart) => (
        <>
          <button className="primary" onClick={restart}>Tekrar</button>
          <a className="btn" href={href.traps(chapterId, next.id)}>Sonraki tuzak</a>
          <a className="btn" href={href.traps(chapterId)}>Tuzak listesi</a>
          <a className="btn" href={href.study(chapterId)}>Çalışmaya dön</a>
        </>
      )}
    />
  );
}
