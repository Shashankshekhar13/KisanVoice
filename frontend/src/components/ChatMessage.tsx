import { speak } from "../services/speech";
import type { Lang } from "../types";

export interface Msg {
  role: "user" | "assistant";
  text: string;
  badge?: string;
}

const HEADING_RE = /^(Symptoms|What to do now|Prevention|When to get expert help|हिंदी सारांश):/i;

function FormattedText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;
        if (idx === 0 && !trimmed.includes("\n") && !HEADING_RE.test(trimmed) && trimmed.length < 60) {
          return (
            <p key={idx} className="text-lg font-bold text-[#112218]">
              {trimmed}
            </p>
          );
        }
        const m = trimmed.match(HEADING_RE);
        if (m) {
          const heading = m[1];
          const rest = trimmed.slice(m[0].length).trim();
          const lines = rest.split("\n").map((l) => l.trim()).filter(Boolean);
          const hasBullets = lines.some((l) => l.startsWith("- "));
          return (
            <div key={idx} className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">{heading}</p>
              {hasBullets ? (
                <ul className="space-y-1 text-[15px] leading-relaxed text-[#1E2E24] list-disc pl-5">
                  {lines.map((l, i) => (
                    <li key={i}>{l.replace(/^-\s*/, "")}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[15px] leading-relaxed text-[#1E2E24] whitespace-pre-line">{rest}</p>
              )}
            </div>
          );
        }
        return (
          <p key={idx} className="text-[15px] leading-relaxed text-[#1E2E24] whitespace-pre-line">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatMessage({ msg, lang }: { msg: Msg; lang: Lang }) {
  const mine = msg.role === "user";
  return (
    <div className={`flex ${mine ? "justify-end msg-right" : "justify-start msg-left"}`}>
      <div
        className={`max-w-[90%] sm:max-w-[84%] rounded-2xl px-5 py-4 text-base leading-relaxed ${
          mine
            ? "rounded-br-sm bg-[#1B4332] text-white shadow-xs whitespace-pre-line"
            : "rounded-bl-sm border border-[#E2DDD2] bg-white text-[#112218] shadow-2xs"
        }`}
      >
        {mine ? msg.text : <FormattedText text={msg.text} />}
        {!mine && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE4] pt-2.5 text-xs">
            {msg.badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE6] px-2.5 py-0.5 font-medium text-[#3F4E45]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2D6A4F]" />
                {msg.badge}
              </span>
            )}
            <button
              type="button"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-[#1B4332] transition-colors hover:bg-[#EAF4EE]"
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
