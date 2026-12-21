import { useRef, useState } from "react";
import { useSettings, type Settings as S } from "../store/settings";
import { useProgress } from "../store/progress";
import type { LineProgress } from "../core/leitner";

export function Settings() {
  const s = useSettings();
  const progress = useProgress();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const set = <K extends keyof S>(key: K, value: S[K]) => s.update({ [key]: value } as Partial<S>);

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify({ version: 1, lines: progress.lines }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `acilis-ilerleme-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importProgress = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as { lines?: Record<string, LineProgress> };
      if (!data.lines || typeof data.lines !== "object") throw new Error();
      progress.replace(data.lines);
      setMsg(`${Object.keys(data.lines).length} hattın ilerlemesi yüklendi.`);
    } catch {
      setMsg("Dosya okunamadı.");
    }
  };

  return (
    <div className="settings">
      <h2>Ayarlar</h2>
      <fieldset>
        <legend>Görünüm</legend>
        <label>Uygulama teması
          <select value={s.appTheme} onChange={(e) => set("appTheme", e.target.value as S["appTheme"])}>
            <option value="dark">Koyu</option>
            <option value="light">Açık</option>
          </select>
        </label>
        <label>Tahta teması
          <select value={s.boardTheme} onChange={(e) => set("boardTheme", e.target.value as S["boardTheme"])}>
            <option value="brown">Kahverengi</option>
            <option value="blue">Mavi</option>
          </select>
        </label>
        <label><input type="checkbox" checked={s.coordinates} onChange={(e) => set("coordinates", e.target.checked)} /> Koordinatlar</label>
        <label><input type="checkbox" checked={s.arrows} onChange={(e) => set("arrows", e.target.checked)} /> Oklar (kitap hamleleri)</label>
        <label><input type="checkbox" checked={s.sound} onChange={(e) => set("sound", e.target.checked)} /> Ses</label>
      </fieldset>
      <fieldset>
        <legend>Motor</legend>
        <label><input type="checkbox" checked={s.engineOn} onChange={(e) => set("engineOn", e.target.checked)} /> Stockfish açık</label>
        <label>Derinlik: {s.engineDepth}
          <input type="range" min={10} max={26} value={s.engineDepth} onChange={(e) => set("engineDepth", Number(e.target.value))} />
        </label>
      </fieldset>
      <fieldset>
        <legend>Antrenman</legend>
        <label>Rakibin hamle gecikmesi: {(s.opponentDelayMs / 1000).toFixed(1).replace(".", ",")} sn
          <input type="range" min={0} max={2000} step={100} value={s.opponentDelayMs} onChange={(e) => set("opponentDelayMs", Number(e.target.value))} />
        </label>
        <label>Yorumun gösterilme süresi
          <select value={s.commentSeconds} onChange={(e) => set("commentSeconds", Number(e.target.value))}>
            <option value={2}>2 saniye</option>
            <option value={3}>3 saniye</option>
            <option value={5}>5 saniye</option>
            <option value={0}>Ben geçene kadar</option>
          </select>
        </label>
      </fieldset>
      <fieldset>
        <legend>İlerleme</legend>
        <div className="row">
          <button onClick={exportProgress}>Dışa aktar (JSON)</button>
          <button onClick={() => file.current?.click()}>İçe aktar</button>
          <button
            onClick={() => {
              if (confirm("Tüm ilerleme silinsin mi?")) {
                progress.reset();
                setMsg("İlerleme sıfırlandı.");
              }
            }}
          >
            Sıfırla
          </button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importProgress(e.target.files[0])} />
        </div>
        {msg && <p className="muted">{msg}</p>}
      </fieldset>
      <button onClick={s.reset}>Ayarları varsayılana döndür</button>
    </div>
  );
}
