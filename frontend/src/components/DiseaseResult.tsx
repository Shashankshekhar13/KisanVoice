import { useState } from "react";
import { submitFeedback } from "../services/api";
import type { CropAnalysis, Lang, WeatherData } from "../types";
import GradCamViewer from "./GradCamViewer";
import { RISK_TEXT } from "./WeatherCard";

function weatherNoteFor(
  label: string | undefined,
  weather: WeatherData | null,
  lang: Lang,
): string | null {
  if (!label || !weather) return null;
  const risks = weather.risks;
  const isFungalOrBacterial =
    label.includes("Bacterial_spot") ||
    label.includes("Early_blight") ||
    label.includes("Late_blight") ||
    label.includes("Leaf_Mold") ||
    label.includes("Septoria_leaf_spot") ||
    label.includes("Target_Spot");

  if (isFungalOrBacterial && risks.includes("wet_humid")) {
    return RISK_TEXT[lang].wet_humid;
  }
  if (label.includes("Spider_mites") && risks.includes("hot_dry")) {
    return RISK_TEXT[lang].hot_dry;
  }
  return null;
}

export default function DiseaseResult({
  data,
  preview,
  lang = "en",
  weather = null,
}: {
  data: CropAnalysis;
  preview: string | null;
  lang?: Lang;
  weather?: WeatherData | null;
}) {
  const [feedback, setFeedback] = useState<boolean | null>(null);

  if (data.status === "unsupported_crop") return null;
  const confident = data.status === "confident";
  const top = data.top_predictions[0];
  const weatherNote = confident ? weatherNoteFor(top?.label, weather, lang) : null;

  async function sendFeedback(helpful: boolean) {
    if (!data.scan_id || feedback !== null) return;
    setFeedback(helpful);
    try {
      await submitFeedback(data.scan_id, helpful);
    } catch {
      /* ignore transient feedback error */
    }
  }

  return (
    <div className="msg-left rounded-2xl border border-white/15 bg-white/[0.04] p-5 backdrop-blur-sm shadow-[0_8px_32px_rgba(0,0,0,0.3)] space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </span>
          <h3 className="text-base font-bold text-white">
            {lang === "hi" ? "पत्ती जांच परिणाम" : "Leaf Check Result"}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            confident
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-amber-500/20 text-amber-300"
          }`}
        >
          {confident
            ? lang === "hi" ? "संभावित समस्या" : "Likely match"
            : lang === "hi" ? "पक्का नहीं" : "Not sure"}
        </span>
      </div>

      {/* Uncertain State — DO NOT show any disease name */}
      {!confident ? (
        <div className="space-y-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
          <p className="text-base font-bold text-amber-200">
            {lang === "hi" ? "पक्का नहीं — साफ़ फोटो फिर से लें" : "Not sure — please retake a clearer photo"}
          </p>
          <ul className="space-y-1.5 text-sm text-white/85 list-disc pl-5">
            {lang === "hi" ? (
              <>
                <li>दिन की रोशनी में टमाटर के केवल एक पत्ते की पास से फोटो लें।</li>
                <li>पत्ता फ्रेम में पूरा और साफ़ फोकस में हो; हाथ या छाया न आए।</li>
              </>
            ) : (
              <>
                <li>Take a close-up of ONE tomato leaf in bright daylight.</li>
                <li>Fill the frame, keep the leaf in focus, and avoid shadows or hands.</li>
              </>
            )}
          </ul>
        </div>
      ) : (
        <>
          {/* Large disease name */}
          {top && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-white/70">
                {lang === "hi" ? "संभावित समस्या" : "Likely problem"}
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-white">{top.disease}</p>
            </div>
          )}

          {/* Assumption note */}
          {data.assumption && (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-sm leading-relaxed text-amber-200">
              {data.assumption}
            </p>
          )}

          {/* Top 3 confidence bars */}
          <ul className="space-y-3">
            {data.top_predictions.slice(0, 3).map((p, idx) => (
              <li key={p.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className={idx === 0 ? "font-semibold text-white" : "text-white/75"}>
                    {p.disease}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-emerald-300">
                    {(p.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      idx === 0
                        ? "bg-gradient-to-r from-[#2D6A4F] to-emerald-400"
                        : "bg-white/25"
                    }`}
                    style={{ width: `${p.confidence * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          {/* Optional Weather Note */}
          {weatherNote && (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-sm leading-relaxed text-amber-200">
              {weatherNote}
            </p>
          )}

          {/* Grad-CAM with toggle */}
          {data.gradcam_png_base64 && (
            <GradCamViewer original={preview} overlayB64={data.gradcam_png_base64} lang={lang} />
          )}

          <p className="text-sm font-medium text-white/75">
            {lang === "hi"
              ? "यह स्थानीय कृषि अधिकारी का विकल्प नहीं है।"
              : "Not a substitute for a local agriculture officer."}
          </p>
        </>
      )}

      {/* Sources & Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {data.sources.length > 0 && (
            <>
              <span className="font-medium text-white/75">
                {lang === "hi" ? "स्रोत:" : "Sources:"}
              </span>
              {data.sources.map((s) => (
                <a
                  key={s.url}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10"
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.title} ↗
                </a>
              ))}
            </>
          )}
        </div>

        {data.scan_id && (
          <div className="flex items-center gap-2 text-xs text-white/80">
            <span>{lang === "hi" ? "क्या यह मददगार था?" : "Was this helpful?"}</span>
            <button
              type="button"
              aria-label="Helpful"
              disabled={feedback !== null}
              onClick={() => void sendFeedback(true)}
              className={`min-h-[36px] min-w-[36px] cursor-pointer rounded-lg px-2 py-1 transition-colors ${
                feedback === true
                  ? "bg-emerald-500/25 text-emerald-300"
                  : "bg-white/10 hover:bg-white/15"
              }`}
            >
              👍
            </button>
            <button
              type="button"
              aria-label="Not helpful"
              disabled={feedback !== null}
              onClick={() => void sendFeedback(false)}
              className={`min-h-[36px] min-w-[36px] cursor-pointer rounded-lg px-2 py-1 transition-colors ${
                feedback === false
                  ? "bg-red-500/25 text-red-300"
                  : "bg-white/10 hover:bg-white/15"
              }`}
            >
              👎
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
