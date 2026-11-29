import type { Lang, WeatherData, WeatherRisk } from "../types";

// Machine-drafted Hindi translations for weather risk awareness messages
export const RISK_TEXT: Record<Lang, Record<WeatherRisk, string>> = {
  en: {
    wet_humid:
      "Wet, humid days ahead: leaf diseases can spread more easily. Check plants and avoid overhead watering.",
    hot_dry:
      "Hot, dry days ahead: watch for spider mites on the underside of leaves.",
    rain_soon:
      "Rain likely soon: sprays can wash off. Read the product label.",
  },
  hi: {
    wet_humid:
      "आगे नमी और गीले दिन हैं: पत्तों के रोग जल्दी फैल सकते हैं। पौधों की जांच करें और ऊपर से सिंचाई से बचें।",
    hot_dry:
      "आगे गर्म और सूखे दिन हैं: पत्तों के नीचे मकड़ी घुन (स्पाइडर माइट) पर नज़र रखें।",
    rain_soon:
      "जल्द बारिश की संभावना है: छिड़काव धुल सकता है। उत्पाद का लेबल पढ़ें।",
  },
};

interface Props {
  lang: Lang;
  place: string;
  weather: WeatherData | null;
  unavailable: boolean;
}

export default function WeatherCard({ lang, place, weather, unavailable }: Props) {
  if (unavailable) {
    return (
      <div className="rounded-2xl border border-[#DFDAD0] bg-white px-4 py-3 text-sm text-[#3F4E45]">
        <span className="font-semibold text-[#112218]">{place}</span> ·{" "}
        {lang === "hi" ? "अभी मौसम उपलब्ध नहीं है" : "Weather unavailable right now"}
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div className="rounded-2xl border border-[#DFDAD0] bg-white p-4 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#112218]">{place}</p>
          <p className="text-xs text-[#4F5D54]">
            {lang === "hi"
              ? "सामान्य जागरूकता, रोग का पूर्वानुमान नहीं"
              : "General awareness, not a disease forecast"}
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-sm">
          {weather.current.temperature_2m !== null && (
            <span className="rounded-lg bg-[#EAF4EE] px-2.5 py-1 font-bold text-[#1B4332]">
              {Math.round(weather.current.temperature_2m)}°C
            </span>
          )}
          {weather.current.relative_humidity_2m !== null && (
            <span className="rounded-lg bg-[#F3EFE6] px-2.5 py-1 text-[#112218]">
              RH {Math.round(weather.current.relative_humidity_2m)}%
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {weather.daily.slice(0, 4).map((d) => (
          <div
            key={d.date}
            className="rounded-xl border border-[#E6E1D6] bg-[#FAF8F3] px-2 py-2 text-center"
          >
            <p className="font-mono text-xs text-[#4F5D54]">{d.date.slice(5)}</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#112218]">
              {d.temp_max !== null ? `${Math.round(d.temp_max)}°` : "--"}
              <span className="text-[#6B7A70]">
                /{d.temp_min !== null ? `${Math.round(d.temp_min)}°` : "--"}
              </span>
            </p>
            <p className="mt-0.5 font-mono text-xs font-medium text-[#2D6A4F]">
              {d.rain_chance !== null ? `${d.rain_chance}% rain` : ""}
            </p>
          </div>
        ))}
      </div>

      {weather.risks.length > 0 && (
        <div className="space-y-1.5">
          {weather.risks.map((code) => (
            <div
              key={code}
              className="rounded-xl border border-[#F59E0B]/35 bg-[#FEF3C7] px-3 py-2 text-sm leading-relaxed text-[#78350F]"
            >
              {RISK_TEXT[lang][code]}
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="text-xs text-[#4F5D54] underline hover:text-[#1B4332]"
        >
          Weather data by Open-Meteo ↗
        </a>
      </div>
    </div>
  );
}
