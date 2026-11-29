import { useEffect, useState } from "react";
import LanguageSelector from "../components/LanguageSelector";
import WeatherCard from "../components/WeatherCard";
import { useProfile } from "../hooks/useProfile";
import { fetchHistory, fetchWeather, geocodePlace } from "../services/api";
import type { GeoPlace, Lang, ScanRecord, WeatherData } from "../types";

const QUICK_PLACES: GeoPlace[] = [
  { name: "Pune", admin1: "Maharashtra", country: "India", latitude: 18.52, longitude: 73.86 },
  { name: "Nashik", admin1: "Maharashtra", country: "India", latitude: 19.9975, longitude: 73.7898 },
  { name: "Indore", admin1: "Madhya Pradesh", country: "India", latitude: 22.7196, longitude: 75.8577 },
  { name: "Ludhiana", admin1: "Punjab", country: "India", latitude: 30.901, longitude: 75.8573 },
  { name: "Bengaluru", admin1: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946 },
];

function scanLabel(r: ScanRecord, lang: Lang): string {
  if (r.status === "confident" && r.disease) return r.disease;
  if (r.status === "unsupported_crop") {
    return lang === "hi" ? "समर्थित फसल नहीं" : "Unsupported crop";
  }
  return lang === "hi" ? "पक्का नहीं" : "Not sure";
}

export default function Weather({
  lang,
  onChangeLang,
  onBack,
  onOpenAssistant,
}: {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onBack: () => void;
  onOpenAssistant: () => void;
}) {
  const { profile, saveProfile, removeProfile } = useProfile();
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [results, setResults] = useState<GeoPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherErr, setWeatherErr] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(false);

  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!profile) {
      setWeather(null);
      setHistory([]);
      return;
    }
    setLoadingWeather(true);
    setWeatherErr(false);
    fetchWeather(profile.latitude, profile.longitude)
      .then((w) => setWeather(w))
      .catch(() => {
        setWeather(null);
        setWeatherErr(true);
      })
      .finally(() => setLoadingWeather(false));

    setLoadingHistory(true);
    fetchHistory(profile.id)
      .then(setHistory)
      .catch(() => setHistory([]))
      .finally(() => setLoadingHistory(false));
  }, [profile]);

  async function handleSearch() {
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    setSearchErr(null);
    try {
      const list = await geocodePlace(q);
      setResults(list);
      if (list.length === 0) {
        setSearchErr(lang === "hi" ? "कोई स्थान नहीं मिला।" : "No matching places found.");
      }
    } catch (e) {
      setSearchErr(e instanceof Error ? e.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  async function selectPlace(place: GeoPlace) {
    setSaving(true);
    setSearchErr(null);
    try {
      const label = [place.name, place.admin1].filter(Boolean).join(", ");
      await saveProfile({
        name: name.trim() || profile?.name || null,
        place: label,
        latitude: place.latitude,
        longitude: place.longitude,
        language: lang,
      });
      setResults([]);
      setQuery("");
    } catch (e) {
      setSearchErr(e instanceof Error ? e.message : "Could not save place.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await removeProfile();
      setConfirmDelete(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F9F7F2] text-[#112218]">
      {/* ── TOP BAR ── */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0D2B1D] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label={lang === "hi" ? "वापस जाएं" : "Back to home"}
              onClick={onBack}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <div>
              <h1 className="text-sm font-bold text-white sm:text-base">
                {lang === "hi" ? "मौसम और जांच इतिहास" : "Field Weather & Scan History"}
              </h1>
              <p className="text-xs font-medium text-[#BEF264]">
                {profile ? profile.place : lang === "hi" ? "अपना गाँव या शहर चुनें" : "Select your village or town"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSelector value={lang} onChange={onChangeLang} />
            <button
              type="button"
              onClick={onOpenAssistant}
              className="hidden min-h-[42px] cursor-pointer rounded-full bg-[#BEF264] px-4 py-2 text-xs font-bold text-[#0D2B1D] transition-colors hover:bg-[#D9F99D] sm:inline-flex sm:items-center"
            >
              {lang === "hi" ? "पत्ती जांच खोलें →" : "Open Leaf Check →"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        {/* ── PLACE PICKER SECTION ── */}
        <section className="rounded-2xl border border-[#DFDAD0] bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#112218]">
                {lang === "hi" ? "अपना स्थान चुनें" : "Check Local Farm Weather"}
              </h2>
              <p className="mt-1 text-sm text-[#4F5D54]">
                {lang === "hi"
                  ? "4-दिन का मौसम पूर्वानुमान, रोग-अनुकूल नमी/गर्मी अलर्ट और अपनी जांच का इतिहास देखें।"
                  : "Search your village or town for a 4-day forecast, humidity/heat awareness, and saved scan history."}
              </p>
            </div>

            {profile && (
              <div>
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDelete}
                      className="cursor-pointer rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      {lang === "hi" ? "पक्का हटाएं" : "Confirm delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="cursor-pointer text-xs font-medium text-[#4F5D54] hover:text-[#112218]"
                    >
                      {lang === "hi" ? "रद्द" : "Cancel"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="cursor-pointer rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    {lang === "hi" ? "मेरा डेटा हटाएं" : "Delete my data"}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === "hi" ? "नाम (वैकल्पिक)" : "Your name (optional)"}
              className="sm:col-span-4 rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#112218] placeholder-[#7B877E] focus:border-[#2D6A4F] focus:outline-none"
            />
            <div className="sm:col-span-8 flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleSearch()}
                placeholder={lang === "hi" ? "गाँव या शहर खोजें (जैसे: पुणे)" : "Search village or town (e.g. Pune)"}
                className="min-w-0 flex-1 rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#112218] placeholder-[#7B877E] focus:border-[#2D6A4F] focus:outline-none"
              />
              <button
                type="button"
                disabled={searching || query.trim().length < 2}
                onClick={() => void handleSearch()}
                className="min-h-[44px] cursor-pointer rounded-xl bg-[#1B4332] px-5 text-sm font-bold text-white transition-colors hover:bg-[#2D6A4F] disabled:opacity-40"
              >
                {searching ? "..." : lang === "hi" ? "खोजें" : "Search"}
              </button>
            </div>
          </div>

          {/* Quick-pick cities */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#4F5D54]">
              {lang === "hi" ? "त्वरित चुनें:" : "Quick pick:"}
            </span>
            {QUICK_PLACES.map((p) => (
              <button
                key={p.name}
                type="button"
                disabled={saving}
                onClick={() => void selectPlace(p)}
                className="cursor-pointer rounded-full border border-[#DFDAD0] bg-[#FAF8F3] px-3 py-1 text-xs font-semibold text-[#112218] transition-colors hover:border-[#2D6A4F] hover:bg-[#EAF4EE]"
              >
                {p.name}
              </button>
            ))}
          </div>

          {/* Geocode search results */}
          {results.length > 0 && (
            <ul className="max-h-48 overflow-y-auto rounded-xl border border-[#DFDAD0] bg-[#FAF8F3] divide-y divide-[#EFECE4]">
              {results.map((r, i) => (
                <li key={`${r.name}-${i}`}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void selectPlace(r)}
                    className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-sm text-[#112218] transition-colors hover:bg-[#EAF4EE]"
                  >
                    <span>
                      <strong className="font-semibold">{r.name}</strong>
                      {(r.admin1 || r.country) && (
                        <span className="text-[#4F5D54]">
                          {" "}
                          · {[r.admin1, r.country].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </span>
                    <span className="text-xs font-semibold text-[#1B4332]">
                      {lang === "hi" ? "चुनें →" : "Select →"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {searchErr && <p className="text-sm font-medium text-red-700">{searchErr}</p>}

          <p className="text-xs text-[#4F5D54]">
            {lang === "hi"
              ? "गोपनीयता: इस सर्वर पर आपका नाम (वैकल्पिक), स्थान और जांच परिणाम सहेजे जाते हैं। फ़ोटो सहेजी नहीं जातीं। मौसम के लिए निर्देशांक Open-Meteo को भेजे जाते हैं।"
              : "Privacy: Stored on this server: your name (optional), place, and scan results. Photos are not stored. Weather requests send coordinates to Open-Meteo."}
          </p>
        </section>

        {/* ── WEATHER + HISTORY GRID ── */}
        {profile && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-lg font-bold text-[#112218]">
                {lang === "hi" ? "4-दिन का मौसम और सतर्कता" : "4-Day Weather & Crop Awareness"}
              </h3>
              {loadingWeather ? (
                <div className="rounded-2xl border border-[#DFDAD0] bg-white p-5 space-y-4 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-1/3 rounded bg-[#E6E1D6]" />
                    <div className="h-4 w-20 rounded bg-[#EFECE4]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {[0, 1, 2, 3].map((n) => (
                      <div key={n} className="h-24 rounded-xl bg-[#F3EFE6]" />
                    ))}
                  </div>
                  <p className="text-xs text-[#4F5D54]">
                    {lang === "hi" ? "मौसम लोड हो रहा है…" : "Loading weather…"}
                  </p>
                </div>
              ) : (
                <WeatherCard
                  lang={lang}
                  place={profile.place}
                  weather={weather}
                  unavailable={weatherErr}
                />
              )}
            </div>

            <div className="lg:col-span-5 space-y-3">
              <h3 className="text-lg font-bold text-[#112218]">
                {lang === "hi" ? "आपका जांच इतिहास" : "Your Scan History"}
              </h3>
              <div className="rounded-2xl border border-[#DFDAD0] bg-white p-4 shadow-2xs">
                {loadingHistory ? (
                  <p className="py-6 text-center text-sm text-[#4F5D54]">
                    {lang === "hi" ? "लोड हो रहा है…" : "Loading…"}
                  </p>
                ) : history.length === 0 ? (
                  <div className="py-6 text-center space-y-3">
                    <p className="text-sm text-[#4F5D54]">
                      {lang === "hi" ? "अभी तक कोई जांच नहीं हुई है।" : "No scans recorded yet."}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAssistant}
                      className="cursor-pointer rounded-full bg-[#1B4332] px-4 py-2 text-xs font-bold text-white hover:bg-[#2D6A4F]"
                    >
                      {lang === "hi" ? "पहली जांच शुरू करें →" : "Start your first check →"}
                    </button>
                  </div>
                ) : (
                  <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                    {history.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-[#E6E1D6] bg-[#FAF8F3] px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#112218]">{scanLabel(r, lang)}</p>
                          <p className="font-mono text-xs text-[#4F5D54]">
                            {new Date(r.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          {r.status === "confident" && r.confidence !== null && (
                            <span className="font-mono text-sm font-bold text-[#1B4332]">
                              {(r.confidence * 100).toFixed(0)}%
                            </span>
                          )}
                          {r.helpful !== null && (
                            <span className="ml-2 text-xs">{r.helpful ? "👍" : "👎"}</span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
