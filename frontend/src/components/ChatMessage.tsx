import { speak } from "../services/speech";
import type { Lang } from "../types";

export interface Msg {
  role: "user" | "assistant";
  text: string;
  badge?: string;
}

export default function ChatMessage({ msg, lang }: { msg: Msg; lang: Lang }) {
  const mine = msg.role === "user";
  return (
    <div className={`flex ${mine ? "justify-end msg-right" : "justify-start msg-left"}`}>
      <div
        className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-base leading-relaxed whitespace-pre-line ${
          mine
            ? "rounded-br-sm bg-gradient-to-r from-[#2D6A4F] to-[#1E5A3F] text-white"
            : "rounded-bl-sm border border-white/15 bg-white/[0.04] text-white/95 backdrop-blur-sm"
        }`}
      >
        {msg.text}
        {!mine && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
            {msg.badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {msg.badge}
              </span>
            )}
            <button
              type="button"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10"
              onClick={() => speak(msg.text, lang)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
              {lang === "hi" ? "सुनें" : "Listen"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
