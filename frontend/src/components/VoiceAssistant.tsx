import { useEffect, useRef, useState } from "react";
import { SUPPORTED_CROPS, TOTAL_CLASSES } from "../data/crops";
import { analyzeCrop, fetchWeather, sendChat } from "../services/api";
import { hasVoiceFor, onVoicesReady, speak, stopSpeaking } from "../services/speech";
import { useProfile } from "../hooks/useProfile";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import type { CropAnalysis, Lang, WeatherData } from "../types";
import ChatMessage, { type Msg } from "./ChatMessage";
import DiseaseResult from "./DiseaseResult";
import ImageUploader from "./ImageUploader";
import LanguageSelector from "./LanguageSelector";
import VoiceButton from "./VoiceButton";

function badge(source: string, fallback: string | null, lang: Lang): string {
  if (source === "local") {
    const base = lang === "hi" ? "स्थानीय ज्ञान (AI नहीं)" : "Local knowledge (no AI)";
    return fallback ? `${base} · AI unavailable` : base;
  }
  return `AI (${source.replace("llm:", "")})`;
}

function spokenSummary(text: string, isPhoto: boolean, needsPhoto = false): string {
  const blocks = text.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 0) return text;
  if (isPhoto) {
    const actionBlock = blocks.find((b) =>
      /^(What to do now|अभी क्या करें)\s*:/i.test(b),
    );
    if (actionBlock) {
      const firstLine = actionBlock
        .replace(/^(What to do now|अभी क्या करें)\s*:\s*/i, "")
        .split(/\n/)
        .map((l) => l.replace(/^[-•]\s*/, "").trim())
        .find(Boolean);
      const title = blocks[0].split("\n")[0];
      return firstLine ? `${title}. ${firstLine}` : title;
    }
    return text;
  }
  if (needsPhoto && blocks.length > 1) {
    const title = blocks[0].split("\n")[0];
    const photoPrompt = blocks[blocks.length - 1];
    return `${title}. ${photoPrompt}`;
  }
  return text;
}

const SAMPLE_PROMPTS: Record<Lang, string[]> = {
  en: ["Brown spots on tomato leaves", "Leaves curling upward", "White powder on leaf"],
  hi: ["टमाटर पर भूरे दाग", "पत्ते ऊपर मुड़ रहे हैं", "पत्ते पर सफेद पाउडर"],
};

export default function VoiceAssistant({
  lang: controlledLang,
  onChangeLang,
  onBack,
}: {
  lang?: Lang;
  onChangeLang?: (l: Lang) => void;
  onBack?: () => void;
}) {
  const [internalLang, setInternalLang] = useState<Lang>("en");
  const lang = controlledLang ?? internalLang;
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busyMode, setBusyMode] = useState<"chat" | "photo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<(() => void) | null>(null);
  const [analysis, setAnalysis] = useState<CropAnalysis | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showTips, setShowTips] = useState(true);
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [lastHeard, setLastHeard] = useState<{ text: string; crop: string | null } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [, setVoicesTick] = useState(0);

  const { profile } = useProfile();
  const [weather, setWeather] = useState<WeatherData | null>(null);

  const sr = useSpeechRecognition(lang);
  const wasListeningRef = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = busyMode !== null;

  useEffect(() => onVoicesReady(() => setVoicesTick((n) => n + 1)), []);
  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (!profile) {
      setWeather(null);
      return;
    }
    fetchWeather(profile.latitude, profile.longitude)
      .then((w) => setWeather(w))
      .catch(() => setWeather(null));
  }, [profile]);

  useEffect(() => {
    if (sr.transcript) setInput(sr.transcript);
  }, [sr.transcript]);

  useEffect(() => {
    if (sr.listening) {
      wasListeningRef.current = true;
      return;
    }
    if (wasListeningRef.current) {
      wasListeningRef.current = false;
      const spoken = sr.transcript.trim();
      if (spoken && !busy) {
        void submitText(spoken, true, true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sr.listening]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, analysis, busyMode]);

  function addAssistant(
    text: string,
    source: string,
    fallback: string | null,
    speechText?: string,
  ) {
    setMessages((m) => [...m, { role: "assistant", text, badge: badge(source, fallback, lang) }]);
    if (autoSpeak) speak(speechText ?? text, lang);
  }

  function fail(e: unknown, retryFn: () => void) {
    const msg = e instanceof Error ? e.message : "Something went wrong.";
    if (msg === "Cannot reach KisanVoice server" && lang === "hi") {
      setError("KisanVoice सर्वर से संपर्क नहीं हो पा रहा है");
    } else {
      setError(msg);
    }
    setLastAction(() => retryFn);
  }

  async function submitText(raw: string, appendUser = true, fromVoice = false) {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    sr.setTranscript("");
    setError(null);
    setLastAction(null);
    setBusyMode("chat");
    if (appendUser) setMessages((m) => [...m, { role: "user", text }]);
    try {
      const r = await sendChat(text, sessionId, lang);
      setSessionId(r.session_id);
      let resolvedCrop = selectedCrop;
      if (r.detected_crop) {
        const isKnown = SUPPORTED_CROPS.some((c) => c.id === r.detected_crop);
        resolvedCrop = isKnown ? r.detected_crop : "other";
        setSelectedCrop(resolvedCrop);
      }
      if (fromVoice) {
        setLastHeard({ text, crop: resolvedCrop });
      } else {
        setLastHeard(null);
      }
      addAssistant(
        r.reply,
        r.source,
        r.fallback_reason,
        spokenSummary(r.reply, false, r.needs_photo),
      );
    } catch (e) {
      fail(e, () => void submitText(text, false, fromVoice));
    } finally {
      setBusyMode(null);
    }
  }

  function send() {
    void submitText(input);
  }

  async function onFile(file: File, appendUser = true) {
    setBusyMode("photo");
    setError(null);
    setLastAction(null);
    if (appendUser) {
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(file));
      setMessages((m) => [
        ...m,
        { role: "user", text: lang === "hi" ? "पत्ते की फोटो भेजी" : "Sent a leaf photo" },
      ]);
    }
    try {
      const r = await analyzeCrop(file, sessionId, lang, profile?.id ?? null, selectedCrop);
      setSessionId(r.session_id);
      setAnalysis(r);
      addAssistant(r.reply, r.source, r.fallback_reason, spokenSummary(r.reply, true));
    } catch (e) {
      fail(e, () => void onFile(file, false));
    } finally {
      setBusyMode(null);
    }
  }

  function newChat() {
    stopSpeaking();
    setSessionId(null);
    setSelectedCrop(null);
    setLastHeard(null);
    setMessages([]);
    setAnalysis(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setError(null);
    setLastAction(null);
    setMenuOpen(false);
  }

  function changeLang(l: Lang) {
    stopSpeaking();
    if (onChangeLang) onChangeLang(l);
    else setInternalLang(l);
  }

  const noVoice = !hasVoiceFor(lang);

  return (
    <div className="assistant-bg flex h-screen flex-col overflow-x-hidden">
      {/* ── CLEAN TOP BAR ── */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0D2B1D] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                aria-label={lang === "hi" ? "वापस जाएं" : "Back to home"}
                onClick={() => {
                  stopSpeaking();
                  onBack();
                }}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-white sm:text-base">KisanVoice</h1>
              <p className="truncate text-xs font-medium text-[#BEF264]">
                {lang === "hi"
                  ? `${SUPPORTED_CROPS.length} फसलें · ${TOTAL_CLASSES} वर्ग`
                  : `${SUPPORTED_CROPS.length} crops · ${TOTAL_CLASSES} classes`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={autoSpeak}
                onClick={() => setAutoSpeak((v) => !v)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
              >
                <span className={`h-2 w-2 rounded-full ${autoSpeak ? "bg-[#BEF264]" : "bg-white/40"}`} />
                <span>{lang === "hi" ? "आवाज़" : "Voice"}</span>
              </button>
              <button
                type="button"
                onClick={newChat}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
              >
                {lang === "hi" ? "नई बातचीत" : "New chat"}
              </button>
            </div>

            <LanguageSelector value={lang} onChange={changeLang} />

            <button
              type="button"
              aria-label="Menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white sm:hidden"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-white/10 bg-[#133826] px-4 py-3 sm:hidden grid grid-cols-2 gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={autoSpeak}
              onClick={() => setAutoSpeak((v) => !v)}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white"
            >
              {autoSpeak
                ? lang === "hi" ? "आवाज़: चालू" : "Voice: On"
                : lang === "hi" ? "आवाज़: बंद" : "Voice: Off"}
            </button>
            <button
              type="button"
              onClick={newChat}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white"
            >
              {lang === "hi" ? "नई बातचीत" : "New chat"}
            </button>
          </div>
        )}
      </header>

      {/* ── FULL-WIDTH SCROLL AREA (scrollbar at right edge, never overlaps composer) ── */}
      <main className="min-h-0 w-full flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col space-y-4 pb-4">
        {messages.length === 0 && (
          <div className="animate-fade-up my-auto py-4 space-y-6">
            <div className="text-center space-y-2">
              <div className="animate-float mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B4332] text-white shadow-[0_8px_20px_rgba(27,67,50,0.22)]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#112218] sm:text-3xl">
                {lang === "hi" ? "फसल की समस्या बताएं" : "What do you see on your crop?"}
              </h2>
              <p className="mx-auto max-w-md text-base text-[#3F4E45]">
                {lang === "hi"
                  ? "बोलकर या लिखकर लक्षण बताएं, या सीधे पत्ते की फोटो भेजें।"
                  : "Speak or type symptoms, or upload a leaf photo directly."}
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {SAMPLE_PROMPTS[lang].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void submitText(p)}
                  className="group flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#DFDAD0] bg-white px-4 py-3 text-left text-sm font-semibold text-[#112218] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2D6A4F] hover:bg-[#EAF4EE] hover:shadow-md active:scale-[0.98]"
                >
                  <span>{p}</span>
                  <span className="text-[#2D6A4F] transition-transform duration-200 group-hover:translate-x-1">→</span>
                </button>
              ))}
            </div>

            {showTips && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2DDD2] bg-white px-4 py-2.5 text-xs text-[#3F4E45]">
                <span>
                  <strong className="text-[#1B4332]">
                    {lang === "hi" ? "फोटो सुझाव: " : "Photo tip: "}
                  </strong>
                  {lang === "hi"
                    ? "दिन की रोशनी में केवल एक पत्ते की साफ़, पास से फोटो लें (हाथ या छाया न हो)।"
                    : "Close-up of ONE leaf in bright daylight, in focus, with no shadows or hands."}
                </span>
                <button
                  type="button"
                  aria-label={lang === "hi" ? "सुझाव बंद करें" : "Dismiss photo tips"}
                  onClick={() => setShowTips(false)}
                  className="min-h-[32px] min-w-[32px] shrink-0 cursor-pointer rounded-lg text-[#4F5D54] hover:bg-[#F3EFE6] hover:text-[#112218]"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <ChatMessage key={i} msg={m} lang={lang} />
        ))}

        {analysis && (
          <DiseaseResult
            data={analysis}
            preview={preview}
            lang={lang}
            weather={weather}
          />
        )}

        {busyMode && (
          <div className="msg-left rounded-2xl border border-[#DFDAD0] bg-white p-4 space-y-3 animate-pulse">
            <div className="h-3 w-1/3 rounded bg-[#E6E1D6]" />
            <div className="h-3 w-5/6 rounded bg-[#EFECE4]" />
            {busyMode === "photo" && <div className="h-24 w-full rounded-xl bg-[#EFECE4]" />}
            <p className="text-xs font-medium text-[#4F5D54]">
              {busyMode === "photo"
                ? lang === "hi" ? "फोटो की जाँच हो रही है…" : "Checking leaf photo…"
                : lang === "hi" ? "जवाब तैयार हो रहा है…" : "Preparing guidance…"}
            </p>
          </div>
        )}

        {error && (
          <div className="msg-left flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
            <span>{error}</span>
            {lastAction && (
              <button
                type="button"
                onClick={lastAction}
                className="min-h-[36px] cursor-pointer rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-bold text-red-800 hover:bg-red-100"
              >
                {lang === "hi" ? "फिर कोशिश करें" : "Retry"}
              </button>
            )}
          </div>
        )}

        {noVoice && autoSpeak && (
          <p className="text-xs font-medium text-[#78350F]">
            {lang === "hi"
              ? "इस ब्राउज़र में हिंदी आवाज़ नहीं मिली; जवाब लिखे दिखेंगे।"
              : "No TTS voice found for this language in your browser."}
          </p>
        )}
        <div ref={endRef} />
        </div>
      </main>

      {/* ── CLEAN SINGLE-ROW COMPOSER DOCK (no overlap) ── */}
      <footer className="shrink-0 border-t border-[#E4DFD4] bg-[#F9F7F2]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto max-w-3xl space-y-2">
          {sr.error && <p className="text-xs font-medium text-red-700">Mic: {sr.error}</p>}
          {lastHeard && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DFDAD0] bg-white px-3 py-1.5 text-xs text-[#3F4E45]">
              <span className="truncate">
                <strong className="text-[#112218]">
                  {lang === "hi" ? "सुना गया:" : "Heard:"}
                </strong>{" "}
                “{lastHeard.text}”
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setInput(lastHeard.text);
                    setLastHeard(null);
                  }}
                  className="cursor-pointer font-semibold text-[#1B4332] underline hover:text-[#2D6A4F]"
                >
                  {lang === "hi" ? "सुधारें" : "Edit"}
                </button>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setLastHeard(null)}
                  className="cursor-pointer text-[#6B7A70] hover:text-[#112218]"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#D4CEC0] bg-white p-2 shadow-sm">
            <VoiceButton
              lang={lang}
              supported={sr.supported}
              listening={sr.listening}
              onStart={sr.start}
              onStop={sr.stop}
            />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder={lang === "hi" ? "यहाँ लिखें या बोलें…" : "Type or edit symptoms…"}
              className="min-w-[140px] flex-1 bg-transparent px-2 py-2 text-base text-[#112218] placeholder-[#6B7A70] focus:outline-none"
            />
            <select
              aria-label={lang === "hi" ? "फसल चुनें" : "Select crop"}
              value={selectedCrop ?? ""}
              onChange={(e) => setSelectedCrop(e.target.value || null)}
              className="h-12 max-w-[145px] cursor-pointer rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-2.5 text-xs font-semibold text-[#112218] focus:border-[#2D6A4F] focus:outline-none"
            >
              <option value="">{lang === "hi" ? "फसल: स्वतः" : "Crop: Auto"}</option>
              {SUPPORTED_CROPS.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === "hi" ? c.hi : c.en}
                </option>
              ))}
              <option value="other">{lang === "hi" ? "अन्य फसल" : "Other crop"}</option>
            </select>
            <ImageUploader lang={lang} busy={busy} onFile={(f) => void onFile(f)} />
            <button
              type="button"
              onClick={send}
              disabled={busy || !input.trim()}
              aria-label={lang === "hi" ? "भेजें" : "Send"}
              className="inline-flex h-12 min-w-[48px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] px-4 text-sm font-bold text-white transition-colors hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="hidden sm:inline">{lang === "hi" ? "भेजें" : "Send"}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" />
              </svg>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
