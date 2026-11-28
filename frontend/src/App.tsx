import { useState } from "react";
import Assistant from "./pages/Assistant";
import Home from "./pages/Home";
import type { Lang } from "./types";

export default function App() {
  const [started, setStarted] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  return started ? (
    <Assistant lang={lang} onChangeLang={setLang} onBack={() => setStarted(false)} />
  ) : (
    <Home lang={lang} onChangeLang={setLang} onStart={() => setStarted(true)} />
  );
}
