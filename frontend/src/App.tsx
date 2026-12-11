import { useEffect, useState } from "react";
import Assistant from "./pages/Assistant";
import Farms from "./pages/Farms";
import Home from "./pages/Home";
import Weather from "./pages/Weather";
import type { Lang } from "./types";

type Page = "home" | "assistant" | "weather" | "farms";

function parseHash(): { page: Page; farmId: string | null } {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash === "assistant") return { page: "assistant", farmId: null };
  if (hash === "weather") return { page: "weather", farmId: null };
  if (hash === "farms") return { page: "farms", farmId: null };
  if (hash.startsWith("farms/")) {
    const id = hash.slice("farms/".length).trim();
    return { page: "farms", farmId: id || null };
  }
  return { page: "home", farmId: null };
}

function setHash(page: Page, farmId: string | null = null) {
  let target = "";
  if (page === "assistant") target = "#/assistant";
  else if (page === "weather") target = "#/weather";
  else if (page === "farms") target = farmId ? `#/farms/${farmId}` : "#/farms";

  if (target) {
    window.history.replaceState(null, "", target);
  } else {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

export default function App() {
  const initial = parseHash();
  const [page, setPage] = useState<Page>(initial.page);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(initial.farmId);
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash();
      setPage(next.page);
      setSelectedFarmId(next.farmId);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function navigate(nextPage: Page, farmId: string | null = null) {
    setPage(nextPage);
    setSelectedFarmId(farmId);
    setHash(nextPage, farmId);
  }

  function handleSelectFarmId(farmId: string | null) {
    setSelectedFarmId(farmId);
    setHash("farms", farmId);
  }

  if (page === "assistant") {
    return (
      <Assistant
        lang={lang}
        onChangeLang={setLang}
        onBack={() => navigate("home")}
      />
    );
  }
  if (page === "weather") {
    return (
      <Weather
        lang={lang}
        onChangeLang={setLang}
        onBack={() => navigate("home")}
        onOpenAssistant={() => navigate("assistant")}
      />
    );
  }
  if (page === "farms") {
    return (
      <Farms
        lang={lang}
        onChangeLang={setLang}
        onBack={() => navigate("home")}
        onOpenAssistant={() => navigate("assistant")}
        onOpenWeather={() => navigate("weather")}
        initialFarmId={selectedFarmId}
        onSelectFarmId={handleSelectFarmId}
      />
    );
  }
  return (
    <Home
      lang={lang}
      onChangeLang={setLang}
      onStart={() => navigate("assistant")}
      onWeather={() => navigate("weather")}
      onFarms={() => navigate("farms")}
    />
  );
}
