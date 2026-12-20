import { explanations } from "../explanations";

const SOURCE = "Claude'un açıklaması · motorla doğrulanmadı";

export function ChapterCharacter({ chapterId }: { chapterId: string }) {
  const e = explanations.chapters[chapterId];
  if (!e) return null;
  return (
    <section className="explanation">
      <h3>Açılışın karakteri</h3>
      <p>{e.karakter}</p>
      <h4>Plan</h4>
      <ul>{e.plan.map((t) => <li key={t}>{t}</li>)}</ul>
      <h4>Dikkat</h4>
      <ul>{e.dikkat.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="source">{SOURCE}</p>
    </section>
  );
}

export function LineIdea({ lineId, title }: { lineId: string; title: string }) {
  const e = explanations.lines[lineId];
  if (!e) return null;
  return (
    <section className="explanation">
      <h3>Varyantın fikri <span className="muted small">· {title}</span></h3>
      <p><strong>Ne oluyor:</strong> {e.fikir}</p>
      <p><strong>Neden böyle:</strong> {e.neden}</p>
      <p><strong>Dikkat:</strong> {e.dikkat}</p>
      <p className="source">{SOURCE}</p>
    </section>
  );
}
