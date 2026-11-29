import { useState } from "react";
import Assistant from "./pages/Assistant";
import Home from "./pages/Home";
import Weather from "./pages/Weather";
import type { Lang } from "./types";

type Page = "home" | "assistant" | "weather";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [lang, setLang] = useState<Lang>("en");

  if (page === "assistant") {
    return <Assistant lang={lang} onChangeLang={setLang} onBack={() => setPage("home")} />;
  }
  if (page === "weather") {
    return (
      <Weather
        lang={lang}
        onChangeLang={setLang}
        onBack={() => setPage("home")}
        onOpenAssistant={() => setPage("assistant")}
      />
    );
  }
  return (
    <Home
      lang={lang}
      onChangeLang={setLang}
      onStart={() => setPage("assistant")}
      onWeather={() => setPage("weather")}
    />
  );
}
