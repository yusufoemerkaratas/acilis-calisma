import { useEffect } from "react";
import { book } from "./book";
import { href, useRoute } from "./router";
import { useSettings } from "./store/settings";
import { Home } from "./pages/Home";
import { Study } from "./pages/Study";
import { Drill } from "./pages/Drill";
import { Traps } from "./pages/Traps";
import { Review } from "./pages/Review";
import { Analysis } from "./pages/Analysis";
import { Settings } from "./pages/Settings";

function ValidationErrors() {
  if (book.errors.length === 0) return null;
  return (
    <div className="error-box" role="alert">
      <strong>Repertuvar verisinde {book.errors.length} hata var. Bu hatlar yüklenmedi; geri kalanı çalışıyor.</strong>
      <ul>
        {book.errors.map((e, i) => (
          <li key={i}>
            <code>{e.lineId}</code>: {e.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const appTheme = useSettings((s) => s.appTheme);
  const boardTheme = useSettings((s) => s.boardTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = appTheme;
    document.documentElement.dataset.board = boardTheme;
  }, [appTheme, boardTheme]);

  let page;
  switch (route.page) {
    case "home": page = <Home />; break;
    case "study": page = <Study chapterId={route.chapter} startNode={route.node} />; break;
    case "drill": page = <Drill key={route.chapter + (route.line ?? "")} chapterId={route.chapter} lineId={route.line} />; break;
    case "traps": page = <Traps key={route.chapter + (route.line ?? "")} chapterId={route.chapter} lineId={route.line} />; break;
    case "review": page = <Review />; break;
    case "analysis": page = <Analysis fen={route.fen} />; break;
    case "settings": page = <Settings />; break;
  }

  return (
    <div className="app">
      <nav className="topbar">
        <a className="brand" href={href.home()}>♞ Açılış Çalışma</a>
        <a href={href.review()}>Tekrar</a>
        <a href={href.analysis()}>Analiz</a>
        <a href={href.settings()}>Ayarlar</a>
      </nav>
      <ValidationErrors />
      <main>{page}</main>
    </div>
  );
}
