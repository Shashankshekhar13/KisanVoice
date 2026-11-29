import { useState } from "react";
import type { Lang } from "../types";

export default function GradCamViewer({
  original,
  overlayB64,
  lang = "en",
}: {
  original: string | null;
  overlayB64: string;
  lang?: Lang;
}) {
  const [showHeatmap, setShowHeatmap] = useState(true);

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#3F4E45]">
          {lang === "hi" ? "मॉडल ने कहाँ देखा" : "What the model looked at"}
        </span>
        <button
          type="button"
          onClick={() => setShowHeatmap((v) => !v)}
          aria-pressed={showHeatmap}
          className="min-h-[36px] cursor-pointer rounded-full border border-[#D4CEC0] bg-[#FAF8F3] px-3 py-1 text-xs font-semibold text-[#1B4332] transition-colors hover:bg-[#EFECE4]"
        >
          {lang === "hi"
            ? showHeatmap
              ? "हीटमैप छिपाएं"
              : "हीटमैप दिखाएं"
            : showHeatmap
              ? "Hide heatmap"
              : "Show heatmap"}
        </button>
      </div>

      <div className={`grid gap-3 ${original && showHeatmap ? "grid-cols-2" : "grid-cols-1 max-w-[260px]"}`}>
        {original && (
          <div className="relative overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F3]">
            <img src={original} alt="Your leaf photo" className="aspect-square w-full object-cover" />
            <span className="absolute bottom-2 left-2 rounded-lg bg-[#112218]/80 px-2.5 py-1 text-xs font-medium text-white">
              {lang === "hi" ? "आपकी फोटो" : "Your photo"}
            </span>
          </div>
        )}
        {showHeatmap && (
          <div className="relative overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F3]">
            <img
              src={`data:image/png;base64,${overlayB64}`}
              alt="Heatmap of leaf areas that influenced the check"
              className="aspect-square w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded-lg bg-[#112218]/80 px-2.5 py-1 text-xs font-medium text-white">
              Grad-CAM
            </span>
          </div>
        )}
      </div>

      <p className="text-xs leading-relaxed text-[#4F5D54]">
        {lang === "hi"
          ? "लाल रंग के हिस्से दिखाते हैं कि मॉडल ने पत्ते के किस भाग पर ध्यान दिया। यह केवल देखने की सहायता है।"
          : "Warm red regions show where the model focused. Use as a visual guide only."}
      </p>
    </div>
  );
}
