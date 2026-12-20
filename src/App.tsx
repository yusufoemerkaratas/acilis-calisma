import { useEffect } from "react";
import { book } from "./book";
import { href, useRoute } from "./router";
import { useSettings } from "./store/settings";
import { Home } from "./pages/Home";
import { Study } from "./pages/Study";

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

function Pending({ name, stage }: { name: string; stage: number }) {
  return <p className="page-msg">{name} ekranı Aşama {stage}'te eklenecek.</p>;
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
    case "drill": page = <Pending name="Antrenman" stage={2} />; break;
    case "traps": page = <Pending name="Tuzak" stage={3} />; break;
    case "review": page = <Pending name="Tekrar" stage={3} />; break;
    case "analysis": page = <Pending name="Serbest analiz" stage={4} />; break;
    case "settings": page = <Pending name="Ayarlar" stage={4} />; break;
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
