import { useState } from "react";
import { geocodePlace } from "../services/api";
import type { GeoPlace, Lang, Profile } from "../types";

interface Props {
  lang: Lang;
  profile: Profile | null;
  onClose: () => void;
  onSave: (data: {
    name?: string | null;
    place: string;
    latitude: number;
    longitude: number;
    language: Lang;
  }) => Promise<Profile>;
  onDelete: () => Promise<void>;
  onChangeLang: (l: Lang) => void;
}

export default function ProfileModal({
  lang,
  profile,
  onClose,
  onSave,
  onDelete,
  onChangeLang,
}: Props) {
  const [name, setName] = useState(profile?.name ?? "");
  const [query, setQuery] = useState(profile?.place ?? "");
  const [results, setResults] = useState<GeoPlace[]>([]);
  const [selected, setSelected] = useState<GeoPlace | null>(
    profile
      ? { name: profile.place, latitude: profile.latitude, longitude: profile.longitude }
      : null,
  );
  const [prefLang, setPrefLang] = useState<Lang>(profile?.language ?? lang);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch() {
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    setError(null);
    try {
      const list = await geocodePlace(q);
      setResults(list);
      if (list.length === 0) {
        setError(lang === "hi" ? "कोई स्थान नहीं मिला।" : "No matching places found.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  async function handleSave() {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const label = [selected.name, selected.admin1].filter(Boolean).join(", ");
      await onSave({
        name: name.trim() || null,
        place: label,
        latitude: selected.latitude,
        longitude: selected.longitude,
        language: prefLang,
      });
      onChangeLang(prefLang);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await onDelete();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete data.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0D1A14] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <h2 className="text-base font-bold text-white">
            {lang === "hi" ? "मेरा स्थान चुनें" : "Set my place"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-white/50 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          {/* Optional Name */}
          <div>
            <label className="block text-xs font-medium text-white/60 mb-1.5">
              {lang === "hi" ? "नाम (वैकल्पिक)" : "Name (optional)"}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === "hi" ? "जैसे: रमेश" : "e.g. Ramesh"}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-base text-white placeholder-white/55 focus:border-emerald-500/50 focus:outline-none"
            />
          </div>

          {/* Place Search */}
          <div>
            <label className="block text-xs font-medium text-white/60 mb-1.5">
              {lang === "hi" ? "गाँव / शहर खोजें" : "Search village or town"}
            </label>
            <div className="flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder={lang === "hi" ? "जैसे: पुणे" : "e.g. Pune"}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-base text-white placeholder-white/55 focus:border-emerald-500/50 focus:outline-none"
              />
              <button
                type="button"
                disabled={searching || query.trim().length < 2}
                onClick={handleSearch}
                className="cursor-pointer rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-40"
              >
                {searching ? "..." : lang === "hi" ? "खोजें" : "Search"}
              </button>
            </div>

            {results.length > 0 && (
              <ul className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-white/10 bg-black/30 divide-y divide-white/5">
                {results.map((r, i) => {
                  const isSel =
                    selected?.latitude === r.latitude && selected?.longitude === r.longitude;
                  return (
                    <li key={`${r.name}-${i}`}>
                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        className={`w-full cursor-pointer px-3 py-2 text-left text-xs transition-colors ${
                          isSel
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "text-white/80 hover:bg-white/5"
                        }`}
                      >
                        <span className="font-semibold">{r.name}</span>
                        {(r.admin1 || r.country) && (
                          <span className="text-white/40">
                            {" "}
                            · {[r.admin1, r.country].filter(Boolean).join(", ")}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {selected && (
              <p className="mt-2 text-xs text-emerald-400">
                ✓ {selected.name}
                {selected.admin1 ? `, ${selected.admin1}` : ""} ({selected.latitude.toFixed(2)},{" "}
                {selected.longitude.toFixed(2)})
              </p>
            )}
          </div>

          {/* Preferred Language */}
          <div>
            <label className="block text-xs font-medium text-white/60 mb-1.5">
              {lang === "hi" ? "पसंदीदा भाषा" : "Preferred language"}
            </label>
            <div className="flex gap-2">
              {(["en", "hi"] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setPrefLang(l)}
                  className={`cursor-pointer rounded-xl px-4 py-1.5 text-xs font-semibold border transition-colors ${
                    prefLang === l
                      ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                      : "border-white/10 bg-white/5 text-white/50"
                  }`}
                >
                  {l === "en" ? "English" : "हिन्दी"}
                </button>
              ))}
            </div>
          </div>

          {/* Privacy note */}
          <p className="rounded-xl border border-white/15 bg-white/[0.04] p-3 text-xs leading-relaxed text-white/80">
            {lang === "hi"
              ? "इस सर्वर पर सहेजा जाता है: आपका नाम (वैकल्पिक), स्थान और जांच परिणाम। फ़ोटो सहेजी नहीं जातीं। मौसम के लिए आपके स्थान के निर्देशांक Open-Meteo को भेजे जाते हैं।"
              : "Stored on this server: your name (optional), place, and scan results. Photos are not stored. Weather requests send your place's coordinates to Open-Meteo."}
          </p>

          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/8">
          {profile ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className="cursor-pointer rounded-xl bg-red-500/20 border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/30"
                >
                  {lang === "hi" ? "पक्का हटाएं" : "Confirm delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="cursor-pointer text-xs text-white/40 hover:text-white"
                >
                  {lang === "hi" ? "रद्द" : "Cancel"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="cursor-pointer text-xs font-medium text-red-400/80 hover:text-red-300"
              >
                {lang === "hi" ? "मेरा डेटा हटाएं" : "Delete my data"}
              </button>
            )
          ) : (
            <span />
          )}

          <button
            type="button"
            disabled={!selected || saving}
            onClick={handleSave}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#2D6A4F] to-[#10B981] px-5 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            {saving ? "..." : lang === "hi" ? "सहेजें" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
