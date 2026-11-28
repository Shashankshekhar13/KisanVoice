import type { Lang } from "../types";

interface Props {
  lang: Lang;
  supported: boolean;
  listening: boolean;
  onStart: () => void;
  onStop: () => void;
}

export default function VoiceButton({ lang, supported, listening, onStart, onStop }: Props) {
  if (!supported) {
    return (
      <span className="hidden sm:inline-block px-2 text-xs text-white/70">
        {lang === "hi" ? "माइक के लिए Chrome/Edge" : "Mic needs Chrome/Edge"}
      </span>
    );
  }
  const label = listening
    ? lang === "hi"
      ? "सुन रहा है…"
      : "Listening…"
    : lang === "hi"
      ? "बोलने के लिए दबाएं"
      : "Tap to speak";

  return (
    <button
      type="button"
      onClick={listening ? onStop : onStart}
      aria-label={listening ? "Stop listening" : label}
      title={label}
      className={`inline-flex h-14 min-w-[56px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-emerald-400 ${
        listening
          ? "mic-listening bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.45)]"
          : "bg-gradient-to-r from-[#2D6A4F] to-[#10B981] text-white shadow-[0_0_16px_rgba(16,185,129,0.25)] hover:shadow-[0_0_24px_rgba(16,185,129,0.4)]"
      }`}
    >
      {listening ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
