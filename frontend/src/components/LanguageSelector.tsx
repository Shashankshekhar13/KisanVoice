import type { Lang } from "../types";

export default function LanguageSelector({
  value,
  onChange,
}: {
  value: Lang;
  onChange: (l: Lang) => void;
}) {
  const items: { id: Lang; label: string }[] = [
    { id: "en", label: "EN" },
    { id: "hi", label: "हिन्दी" },
  ];
  return (
    <div
      className="inline-flex rounded-full border border-white/15 bg-white/5 p-1"
      role="group"
      aria-label="Language"
    >
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          onClick={() => onChange(i.id)}
          aria-pressed={value === i.id}
          className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full px-3.5 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-emerald-400 ${
            value === i.id
              ? "bg-gradient-to-r from-[#2D6A4F] to-[#10B981] text-white shadow-[0_0_12px_rgba(16,185,129,0.25)]"
              : "text-white/75 hover:text-white"
          }`}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}
