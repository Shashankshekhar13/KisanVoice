import { useEffect, useState } from "react";
import { fetchHistory } from "../services/api";
import type { Lang, ScanRecord } from "../types";

interface Props {
  lang: Lang;
  profileId: string | null;
  onClose: () => void;
  onSetPlace: () => void;
}

function scanLabel(r: ScanRecord, lang: Lang): string {
  if (r.status === "confident" && r.disease) return r.disease;
  if (r.status === "unsupported_crop") {
    return lang === "hi" ? "टमाटर की फसल नहीं" : "Not a tomato crop";
  }
  return lang === "hi" ? "पक्का नहीं" : "Not sure";
}

export default function HistoryModal({ lang, profileId, onClose, onSetPlace }: Props) {
  const [items, setItems] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profileId) {
      setLoading(false);
      return;
    }
    fetchHistory(profileId)
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load history."))
      .finally(() => setLoading(false));
  }, [profileId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0D1A14] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <h2 className="text-base font-bold text-white">
            {lang === "hi" ? "जांच इतिहास" : "Scan History"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-white/50 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        {!profileId ? (
          <div className="space-y-3 py-4 text-center">
            <p className="text-xs text-white/50">
              {lang === "hi"
                ? "इतिहास सहेजने के लिए पहले अपना स्थान सेट करें।"
                : "Set your place first to save and view scan history."}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSetPlace();
              }}
              className="cursor-pointer rounded-xl bg-emerald-500/20 border border-emerald-500/30 px-4 py-2 text-xs font-semibold text-emerald-300"
            >
              {lang === "hi" ? "स्थान चुनें" : "Set my place"}
            </button>
          </div>
        ) : loading ? (
          <p className="py-6 text-center text-xs text-white/40">
            {lang === "hi" ? "लोड हो रहा है…" : "Loading…"}
          </p>
        ) : error ? (
          <p className="py-4 text-center text-xs text-red-400">{error}</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-xs text-white/40">
            {lang === "hi" ? "अभी तक कोई जांच नहीं हुई है।" : "No scans recorded yet."}
          </p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {items.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-white">{scanLabel(r, lang)}</p>
                  <p className="font-mono text-[10px] text-white/40">
                    {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  {r.status === "confident" && r.confidence !== null && (
                    <span className="font-mono text-xs font-bold text-emerald-400">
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
  );
}
