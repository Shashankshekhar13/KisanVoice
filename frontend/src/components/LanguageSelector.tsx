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
      className="inline-flex rounded-full border border-[#D9D3C5] bg-[#EDE9DF] p-1"
      role="group"
      aria-label="Language"
    >
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          onClick={() => onChange(i.id)}
          aria-pressed={value === i.id}
          className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full px-3.5 text-sm font-semibold transition-all ${
            value === i.id
              ? "bg-[#1B4332] text-white shadow-xs"
              : "text-[#3F4E45] hover:text-[#112218]"
          }`}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}
