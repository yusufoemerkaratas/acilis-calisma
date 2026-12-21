import { useState } from "react";
import { book } from "../book";
import { Trainer, type TrainerResult } from "../components/Trainer";
import { dueLineIds, useProgress } from "../store/progress";
import { href } from "../router";

export function Review() {
  const progress = useProgress();
  // The queue is fixed when the screen opens; results update progress as we go.
  const [queue] = useState(() => dueLineIds([...book.lines.keys()].filter((id) => !book.lines.get(id)!.avoid), progress.lines));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<{ lineId: string; r: TrainerResult }[]>([]);

  if (queue.length === 0) {
    return <p className="page-msg">Bugün tekrar edilecek hat yok. <a href={href.home()}>Ana sayfaya dön</a></p>;
  }
  if (index >= queue.length) {
    const perfect = results.filter((x) => x.r.perfect).length;
    return (
      <div className="list-page">
        <h2>Tekrar bitti</h2>
        <p>{queue.length} hattın {perfect} tanesi hatasız.</p>
        <ul>
          {results.map(({ lineId, r }) => (
            <li key={lineId}>
              {r.perfect ? "✓" : "✗"} {book.lines.get(lineId)!.title} — doğru {r.correct}, yanlış {r.wrong}
            </li>
          ))}
        </ul>
        <a className="btn primary" href={href.home()}>Ana sayfa</a>
      </div>
    );
  }

  const lineId = queue[index];
  const line = book.lines.get(lineId)!;
  const tree = book.trees.get(line.chapter)!;
  return (
    <div>
      <div className="drill-bar">Tekrar: {index + 1} / {queue.length}</div>
      <Trainer
        key={lineId}
        tree={tree}
        lineId={lineId}
        onFinish={(r) => {
          progress.record([lineId], r.perfect);
          setResults((rs) => [...rs, { lineId, r }]);
        }}
        endActions={(restart) => (
          <>
            <button className="primary" onClick={() => setIndex(index + 1)}>
              {index + 1 < queue.length ? "Sonraki hat" : "Özeti göster"}
            </button>
            <button onClick={restart}>Tekrar</button>
          </>
        )}
      />
    </div>
  );
}
