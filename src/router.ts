import { useEffect, useState } from "react";

export type Route =
  | { page: "home" }
  | { page: "study"; chapter: string; node?: string }
  | { page: "drill"; chapter: string; line?: string }
  | { page: "traps"; chapter: string; line?: string }
  | { page: "review" }
  | { page: "analysis"; fen?: string }
  | { page: "settings" };

export function parseHash(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query);
  switch (parts[0]) {
    case "calis":
      return parts[1] ? { page: "study", chapter: parts[1], node: params.get("n") ?? undefined } : { page: "home" };
    case "antrenman":
      return parts[1] ? { page: "drill", chapter: parts[1], line: parts[2] } : { page: "home" };
    case "tuzaklar":
      return parts[1] ? { page: "traps", chapter: parts[1], line: parts[2] } : { page: "home" };
    case "tekrar":
      return { page: "review" };
    case "analiz":
      return { page: "analysis", fen: params.get("fen") ?? undefined };
    case "ayarlar":
      return { page: "settings" };
    default:
      return { page: "home" };
  }
}

export const href = {
  home: () => "#/",
  study: (chapter: string, node?: string) =>
    `#/calis/${encodeURIComponent(chapter)}${node ? `?n=${encodeURIComponent(node)}` : ""}`,
  drill: (chapter: string, line?: string) =>
    `#/antrenman/${encodeURIComponent(chapter)}${line ? `/${encodeURIComponent(line)}` : ""}`,
  traps: (chapter: string, line?: string) =>
    `#/tuzaklar/${encodeURIComponent(chapter)}${line ? `/${encodeURIComponent(line)}` : ""}`,
  review: () => "#/tekrar",
  analysis: (fen?: string) => `#/analiz${fen ? `?fen=${encodeURIComponent(fen)}` : ""}`,
  settings: () => "#/ayarlar",
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
