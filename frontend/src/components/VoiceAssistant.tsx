import { useEffect, useRef, useState } from "react";
import { analyzeCrop, fetchWeather, sendChat } from "../services/api";
import { hasVoiceFor, onVoicesReady, speak, stopSpeaking } from "../services/speech";
import { useProfile } from "../hooks/useProfile";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import type { CropAnalysis, Lang, WeatherData } from "../types";
import ChatMessage, { type Msg } from "./ChatMessage";
import DiseaseResult from "./DiseaseResult";
import HistoryModal from "./HistoryModal";
import ImageUploader from "./ImageUploader";
import LanguageSelector from "./LanguageSelector";
import ProfileModal from "./ProfileModal";
import VoiceButton from "./VoiceButton";
import WeatherCard from "./WeatherCard";

function badge(source: string, fallback: string | null, lang: Lang): string {
  if (source === "local") {
    const base = lang === "hi" ? "स्थानीय ज्ञान (AI नहीं)" : "Local knowledge (no AI)";
    return fallback ? `${base} · AI unavailable` : base;
  }
  return `AI (${source.replace("llm:", "")})`;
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [, setVoicesTick] = useState(0);

  const { profile, saveProfile, removeProfile } = useProfile();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherErr, setWeatherErr] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const sr = useSpeechRecognition(lang);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = busyMode !== null;

  useEffect(() => onVoicesReady(() => setVoicesTick((n) => n + 1)), []);
  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (!profile) {
      setWeather(null);
      setWeatherErr(false);
      return;
    }
    setWeatherErr(false);
    fetchWeather(profile.latitude, profile.longitude)
      .then((w) => setWeather(w))
      .catch(() => {
        setWeather(null);
        setWeatherErr(true);
      });
  }, [profile]);

  useEffect(() => {
    if (sr.transcript) setInput(sr.transcript);
  }, [sr.transcript]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, analysis, busyMode]);

  function addAssistant(text: string, source: string, fallback: string | null) {
    setMessages((m) => [...m, { role: "assistant", text, badge: badge(source, fallback, lang) }]);
    if (autoSpeak) speak(text, lang);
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

  async function submitText(raw: string, appendUser = true) {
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
      addAssistant(r.reply, r.source, r.fallback_reason);
    } catch (e) {
      fail(e, () => void submitText(text, false));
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
      const r = await analyzeCrop(file, sessionId, lang, profile?.id ?? null);
      setSessionId(r.session_id);
      setAnalysis(r);
      addAssistant(r.reply, r.source, r.fallback_reason);
    } catch (e) {
      fail(e, () => void onFile(file, false));
    } finally {
      setBusyMode(null);
    }
  }

  function newChat() {
    stopSpeaking();
    setSessionId(null);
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
      {/* ── TOP BAR ── */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070F0B]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                aria-label={lang === "hi" ? "वापस जाएं" : "Back to home"}
                onClick={() => {
                  stopSpeaking();
                  onBack();
                }}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/85 transition-colors hover:bg-white/10"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-white sm:text-base">KisanVoice</h1>
              <p className="truncate text-xs text-emerald-300">
                {lang === "hi" ? "केवल टमाटर के पत्ते" : "Tomato leaves only"}
                {profile ? ` · ${profile.place}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop controls (>= 640px) */}
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{profile ? (lang === "hi" ? "स्थान" : "Place") : lang === "hi" ? "स्थान चुनें" : "Set place"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{lang === "hi" ? "इतिहास" : "History"}</span>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={autoSpeak}
                onClick={() => setAutoSpeak((v) => !v)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                <span className={`h-2 w-2 rounded-full ${autoSpeak ? "bg-emerald-400" : "bg-white/30"}`} />
                <span>{lang === "hi" ? "आवाज़" : "Voice"}</span>
              </button>
              <button
                type="button"
                onClick={newChat}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                {lang === "hi" ? "नई बातचीत" : "New chat"}
              </button>
            </div>

            <LanguageSelector value={lang} onChange={changeLang} />

            {/* Mobile menu button (< 640px) */}
            <button
              type="button"
              aria-label="Menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/85 sm:hidden"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {menuOpen && (
          <div className="border-t border-white/10 bg-[#0D1A14] px-4 py-3 sm:hidden grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setShowProfile(true);
              }}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white"
            >
              {profile ? (lang === "hi" ? "स्थान बदलें" : "Change place") : lang === "hi" ? "स्थान चुनें" : "Set place"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setShowHistory(true);
              }}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white"
            >
              {lang === "hi" ? "इतिहास" : "History"}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={autoSpeak}
              onClick={() => setAutoSpeak((v) => !v)}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white"
            >
              {autoSpeak
                ? lang === "hi" ? "आवाज़: चालू" : "Voice: On"
                : lang === "hi" ? "आवाज़: बंद" : "Voice: Off"}
            </button>
            <button
              type="button"
              onClick={newChat}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white"
            >
              {lang === "hi" ? "नई बातचीत" : "New chat"}
            </button>
          </div>
        )}
      </header>

      {/* ── MESSAGES ── */}
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {profile && (
          <WeatherCard
            lang={lang}
            place={profile.place}
            weather={weather}
            unavailable={weatherErr}
          />
        )}

        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-5">
              <p className="text-base font-bold text-white">
                {lang === "hi" ? "नमस्ते! फसल की समस्या बताएं" : "Describe what you see on your tomato crop"}
              </p>
              <p className="mt-1 text-base text-white/80">
                {lang === "hi"
                  ? "बोलकर या लिखकर लक्षण बताएं, और टमाटर के पत्ते की फोटो भेजें।"
                  : "Speak or type symptoms, and send a photo of a tomato leaf."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SAMPLE_PROMPTS[lang].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void submitText(p)}
                    className="min-h-[40px] cursor-pointer rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
                  >
                    {p} →
                  </button>
                ))}
              </div>
            </div>

            {showTips && (
              <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-emerald-300">
                    {lang === "hi" ? "साफ़ फोटो लेने के सुझाव" : "Photo tips for a better check"}
                  </p>
                  <button
                    type="button"
                    aria-label={lang === "hi" ? "सुझाव बंद करें" : "Dismiss photo tips"}
                    onClick={() => setShowTips(false)}
                    className="min-h-[36px] min-w-[36px] cursor-pointer rounded-lg text-xs text-white/75 hover:bg-white/10"
                  >
                    ✕
                  </button>
                </div>
                <ul className="space-y-1 text-sm text-white/80 list-disc pl-5">
                  {lang === "hi" ? (
                    <>
                      <li>दिन की रोशनी में केवल एक पत्ते की पास से फोटो लें।</li>
                      <li>पत्ता फ्रेम में पूरा और साफ़ फोकस में रखें।</li>
                      <li>पत्ते पर हाथ या छाया न आने दें।</li>
                    </>
                  ) : (
                    <>
                      <li>Take a close-up of ONE leaf in bright daylight.</li>
                      <li>Fill the frame and keep the leaf in sharp focus.</li>
                      <li>Avoid shadows or hands covering the leaf.</li>
                    </>
                  )}
                </ul>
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

        {/* Loading Skeleton */}
        {busyMode && (
          <div className="msg-left rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-3 animate-pulse">
            <div className="h-3 w-1/3 rounded bg-white/15" />
            <div className="h-3 w-5/6 rounded bg-white/10" />
            {busyMode === "photo" && <div className="h-24 w-full rounded-xl bg-white/10" />}
            <p className="text-xs text-white/75">
              {busyMode === "photo"
                ? lang === "hi" ? "फोटो की जाँच हो रही है…" : "Checking leaf photo…"
                : lang === "hi" ? "जवाब तैयार हो रहा है…" : "Preparing guidance…"}
            </p>
          </div>
        )}

        {/* Error State with Retry */}
        {error && (
          <div className="msg-left flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/15 px-4 py-3 text-sm font-medium text-red-200">
            <span>{error}</span>
            {lastAction && (
              <button
                type="button"
                onClick={lastAction}
                className="min-h-[36px] cursor-pointer rounded-lg border border-red-300/30 bg-red-500/20 px-3 py-1 text-xs font-bold text-white hover:bg-red-500/30"
              >
                {lang === "hi" ? "फिर कोशिश करें" : "Retry"}
              </button>
            )}
          </div>
        )}

        {noVoice && autoSpeak && (
          <p className="text-xs text-amber-300">
            {lang === "hi"
              ? "इस ब्राउज़र में हिंदी आवाज़ नहीं मिली; जवाब लिखे दिखेंगे।"
              : "No TTS voice found for this language in your browser."}
          </p>
        )}
        <div ref={endRef} />
      </main>

      {/* ── INPUT BAR ── */}
      <footer className="mx-auto w-full max-w-3xl px-3 pb-4 pt-2 sm:px-4">
        {sr.error && <p className="mb-2 text-xs text-red-300">Mic: {sr.error}</p>}
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] p-2 backdrop-blur-xl">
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
            className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-base text-white placeholder-white/60 focus:outline-none"
          />
          <ImageUploader lang={lang} busy={busy} onFile={(f) => void onFile(f)} />
          <button
            type="button"
            onClick={send}
            disabled={busy || !input.trim()}
            aria-label={lang === "hi" ? "भेजें" : "Send"}
            className="inline-flex h-12 min-w-[48px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2D6A4F] to-[#10B981] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="hidden sm:inline">{lang === "hi" ? "भेजें" : "Send"}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" />
            </svg>
          </button>
        </div>
      </footer>

      {showProfile && (
        <ProfileModal
          lang={lang}
          profile={profile}
          onClose={() => setShowProfile(false)}
          onSave={saveProfile}
          onDelete={removeProfile}
          onChangeLang={changeLang}
        />
      )}

      {showHistory && (
        <HistoryModal
          lang={lang}
          profileId={profile?.id ?? null}
          onClose={() => setShowHistory(false)}
          onSetPlace={() => setShowProfile(true)}
        />
      )}
    </div>
  );
}
