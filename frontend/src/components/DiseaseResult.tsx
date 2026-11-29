import { useState } from "react";
import { SUPPORTED_CROPS } from "../data/crops";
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
  const cropInfo = SUPPORTED_CROPS.find((c) => c.id === (data.crop ?? top?.crop));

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
    <div className="msg-left rounded-2xl border border-[#DFDAD0] bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF4EE] text-[#1B4332]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </span>
          <h3 className="text-base font-bold text-[#112218]">
            {lang === "hi" ? "पत्ती जांच परिणाम" : "Leaf Check Result"}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            confident
              ? "bg-[#EAF4EE] text-[#1B4332]"
              : "bg-[#FEF3C7] text-[#78350F]"
          }`}
        >
          {confident
            ? lang === "hi" ? "संभावित समस्या" : "Likely match"
            : lang === "hi" ? "पक्का नहीं" : "Not sure"}
        </span>
      </div>

      {!confident ? (
        <div className="space-y-3 rounded-xl border border-[#F59E0B]/35 bg-[#FEF3C7] p-4">
          <p className="text-base font-bold text-[#78350F]">
            {lang === "hi" ? "पक्का नहीं — साफ़ फोटो फिर से लें" : "Not sure — please retake a clearer photo"}
          </p>
          <ul className="space-y-1.5 text-sm text-[#451A03] list-disc pl-5">
            {lang === "hi" ? (
              <>
                <li>दिन की रोशनी में एक पत्ते की पास से फोटो लें।</li>
                <li>पत्ता फ्रेम में पूरा और साफ़ फोकस में हो; हाथ या छाया न आए।</li>
              </>
            ) : (
              <>
                <li>Take a close-up of ONE leaf in bright daylight.</li>
                <li>Fill the frame, keep the leaf in focus, and avoid shadows or hands.</li>
              </>
            )}
          </ul>
        </div>
      ) : (
        <>
          {top && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4F5D54]">
                {lang === "hi" ? "संभावित समस्या" : "Likely problem"}
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-[#112218]">{top.disease}</p>
            </div>
          )}

          {data.assumption && (
            <p className="rounded-xl border border-[#F59E0B]/35 bg-[#FEF3C7] px-3.5 py-2.5 text-sm leading-relaxed text-[#78350F]">
              {data.assumption}
            </p>
          )}

          <ul className="space-y-3">
            {data.top_predictions.slice(0, 3).map((p, idx) => (
              <li key={p.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className={idx === 0 ? "font-semibold text-[#112218]" : "text-[#4F5D54]"}>
                    {p.disease}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#1B4332]">
                    {(p.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EFECE4]">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      idx === 0 ? "bg-[#2D6A4F]" : "bg-[#B7D7C5]"
                    }`}
                    style={{ width: `${p.confidence * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          {weatherNote && (
            <p className="rounded-xl border border-[#F59E0B]/35 bg-[#FEF3C7] px-3.5 py-2.5 text-sm leading-relaxed text-[#78350F]">
              {weatherNote}
            </p>
          )}

          {data.gradcam_png_base64 && (
            <GradCamViewer original={preview} overlayB64={data.gradcam_png_base64} lang={lang} />
          )}

          {cropInfo && (
            <p className="text-xs leading-relaxed text-[#4F5D54]">
              {lang === "hi"
                ? `${cropInfo.hi} के लिए केवल इन ${cropInfo.problems.hi.length} समस्याओं की जाँच होती है: ${cropInfo.problems.hi.join(", ")}`
                : `Checks only these ${cropInfo.problems.en.length} problems for ${cropInfo.en}: ${cropInfo.problems.en.join(", ")}`}
            </p>
          )}

          <p className="text-sm font-medium text-[#3F4E45]">
            {lang === "hi"
              ? "यह स्थानीय कृषि अधिकारी का विकल्प नहीं है।"
              : "Not a substitute for a local agriculture officer."}
          </p>
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE4] pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {data.sources.length > 0 && (
            <>
              <span className="font-semibold text-[#3F4E45]">
                {lang === "hi" ? "स्रोत:" : "Sources:"}
              </span>
              {data.sources.map((s) => (
                <a
                  key={s.url}
                  className="rounded-full border border-[#D4CEC0] bg-[#FAF8F3] px-2.5 py-1 text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#EAF4EE]"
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
          <div className="flex items-center gap-2 text-xs text-[#3F4E45]">
            <span>{lang === "hi" ? "क्या यह मददगार था?" : "Was this helpful?"}</span>
            <button
              type="button"
              aria-label="Helpful"
              disabled={feedback !== null}
              onClick={() => void sendFeedback(true)}
              className={`min-h-[36px] min-w-[36px] cursor-pointer rounded-lg px-2 py-1 transition-colors ${
                feedback === true
                  ? "bg-[#EAF4EE] text-[#1B4332]"
                  : "bg-[#F3EFE6] hover:bg-[#E7E1D4]"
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
                  ? "bg-red-100 text-red-700"
                  : "bg-[#F3EFE6] hover:bg-[#E7E1D4]"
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
