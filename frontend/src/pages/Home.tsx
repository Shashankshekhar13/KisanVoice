import LanguageSelector from "../components/LanguageSelector";
import type { Lang } from "../types";

const TOMATO_CLASSES: { en: string; hi: string }[] = [
  { en: "Bacterial spot", hi: "जीवाणु धब्बा (बैक्टीरियल स्पॉट)" },
  { en: "Early blight", hi: "अगेती झुलसा" },
  { en: "Late blight", hi: "पछेती झुलसा" },
  { en: "Leaf mold", hi: "पत्ती का फफूंद (लीफ मोल्ड)" },
  { en: "Septoria leaf spot", hi: "सेप्टोरिया पत्ती धब्बा" },
  { en: "Two-spotted spider mite", hi: "दो-धब्बेदार मकड़ी घुन (स्पाइडर माइट)" },
  { en: "Target spot", hi: "टारगेट स्पॉट" },
  { en: "Yellow leaf curl virus", hi: "पीला पत्ता मरोड़ विषाणु" },
  { en: "Tomato mosaic virus", hi: "टमाटर मोज़ेक विषाणु" },
  { en: "Healthy leaf", hi: "स्वस्थ पत्ता" },
];

const COPY = {
  en: {
    navFeatures: "Features",
    navLimits: "Limits",
    navCoverage: "Coverage",
    helplineLabel: "Kisan Helpline",
    launch: "Open Assistant",
    badge: "Tomato Leaf Check · Voice + Photo",
    titleA: "Check your tomato leaf.",
    titleB: "In your voice.",
    subtitle:
      "Speak in Hindi or English, send a photo of a tomato leaf, and get the likely problem, a heatmap of what the model looked at, and simple next steps. Works with a built-in knowledge base, no API key needed.",
    ctaPrimary: "Check a Leaf",
    ctaSecondary: "See Limits",
    stat1Val: "10",
    stat1Label: "Tomato classes",
    stat2Val: "EN + हिन्दी",
    stat2Label: "Voice and text",
    stat3Val: "0",
    stat3Label: "API keys needed",
    stat4Val: "Top 3",
    stat4Label: "Possible problems shown",
    showcaseTag: "SAMPLE RESULT",
    sampleNotice: "Sample, not a real measurement",
    exampleChip: "Example",
    detectedLabel: "LIKELY PROBLEM",
    detectedDisease: "Early Blight",
    pred1: "Early blight",
    pred2: "Target spot",
    voiceTag: "VOICE · हिन्दी",
    voiceSample: "संक्रमित निचले पत्ते हटा दें और जड़ के पास सिंचाई करें।",
    f1Title: "Bilingual Voice & Hinglish",
    f1Desc: "Speak or type in Hindi, Hinglish, or English, and hear guidance read aloud.",
    f2Title: "Heatmap Visual Aid",
    f2Desc: "Grad-CAM highlights the leaf regions the vision model focused on.",
    f3Title: "Extension-Sourced Steps",
    f3Desc: "Practical guidance inspired by UC IPM, Cornell & TNAU—no brand names or dosages.",
    f4Title: "Built-in Knowledge Base",
    f4Desc: "Runs locally with a built-in knowledge base and vision model—no API key required.",
    limitsTitle: "Know the Limits",
    limits: [
      "Tomato leaves only: checks 10 tomato leaf classes and does not support other crops yet.",
      "Trained on lab-style PlantVillage photos, so real farm photos with varied lighting or backgrounds can be less accurate.",
      "Not a replacement for a local agriculture officer or Krishi Vigyan Kendra (KVK).",
      "Voice input in Chrome uses an online speech service, so it needs an internet connection.",
    ],
    coverageTitle: "Supported Tomato Leaf Classes (10)",
    coverageMore: "More crops: coming later.",
    bannerTitle: "Ready to check your tomato leaf?",
    bannerBtn: "Open Assistant",
    footerNote: "Always confirm with your local agriculture officer or KVK before spraying.",
  },
  hi: {
    navFeatures: "विशेषताएं",
    navLimits: "सीमाएं",
    navCoverage: "कवरेज",
    helplineLabel: "किसान हेल्पलाइन",
    launch: "सहायक खोलें",
    badge: "टमाटर पत्ती जांच · आवाज़ + फोटो",
    titleA: "टमाटर के पत्ते की जांच।",
    titleB: "आपकी भाषा में।",
    subtitle:
      "हिंदी या अंग्रेज़ी में बोलें, टमाटर के पत्ते की फोटो भेजें, और संभावित समस्या, मॉडल द्वारा देखे गए हिस्से का हीटमैप और सरल अगले कदम जानें। बिना किसी API कुंजी के भी काम करता है।",
    ctaPrimary: "पत्ते की जांच करें",
    ctaSecondary: "सीमाएं देखें",
    stat1Val: "10",
    stat1Label: "टमाटर वर्ग",
    stat2Val: "EN + हिन्दी",
    stat2Label: "आवाज़ और टेक्स्ट",
    stat3Val: "0",
    stat3Label: "API कुंजी ज़रूरत",
    stat4Val: "Top 3",
    stat4Label: "संभावित समस्याएं",
    showcaseTag: "नमूना परिणाम",
    sampleNotice: "नमूना, वास्तविक माप नहीं",
    exampleChip: "उदाहरण",
    detectedLabel: "संभावित समस्या",
    detectedDisease: "अगेती झुलसा",
    pred1: "अगेती झुलसा",
    pred2: "टारगेट स्पॉट",
    voiceTag: "आवाज़ · हिन्दी",
    voiceSample: "संक्रमित निचले पत्ते हटा दें और जड़ के पास सिंचाई करें।",
    f1Title: "हिंदी, हिंग्लिश और अंग्रेज़ी",
    f1Desc: "अपनी भाषा में बोलें या लिखें और सलाह को आवाज़ में सुनें।",
    f2Title: "हीटमैप दृश्य सहायता",
    f2Desc: "Grad-CAM दिखाता है कि मॉडल ने पत्ते के किस हिस्से पर ध्यान दिया।",
    f3Title: "विश्वसनीय कृषि सलाह",
    f3Desc: "UC IPM, Cornell व TNAU से प्रेरित सलाह—बिना किसी ब्रांड नाम या खुराक के।",
    f4Title: "अंतर्निहित ज्ञान आधार",
    f4Desc: "स्थानीय ज्ञान आधार और विज़न मॉडल के साथ चलता है—API कुंजी की ज़रूरत नहीं।",
    limitsTitle: "सीमाएं जानें",
    limits: [
      "केवल टमाटर के पत्ते: यह केवल टमाटर के 10 वर्गों की जांच करता है, अन्य फसलों के लिए नहीं।",
      "लैब-शैली की PlantVillage तस्वीरों पर प्रशिक्षित है, इसलिए खेत की वास्तविक तस्वीरों में सटीकता कम हो सकती है।",
      "यह स्थानीय कृषि अधिकारी या कृषि विज्ञान केंद्र (KVK) का विकल्प नहीं है।",
      "Chrome में बोलकर लिखने (वॉयस इनपुट) के लिए इंटरनेट की आवश्यकता होती है।",
    ],
    coverageTitle: "समर्थित टमाटर पत्ती वर्ग (10)",
    coverageMore: "अन्य फसलें: जल्द आ रही हैं।",
    bannerTitle: "अपने टमाटर के पत्ते की जांच करें?",
    bannerBtn: "सहायक खोलें",
    footerNote: "छिड़काव से पहले अपने नज़दीकी कृषि अधिकारी या KVK से सलाह ज़रूर लें।",
  },
} as const;

export default function Home({
  lang,
  onChangeLang,
  onStart,
}: {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onStart: () => void;
}) {
  const t = COPY[lang];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#070F0B] text-[#E8EDE9]">
      {/* ── NAV ── */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070F0B]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2D6A4F] to-[#10B981]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">KisanVoice</span>
              <span className="block text-xs text-white/70">
                {lang === "hi" ? "केवल टमाटर के पत्ते" : "Tomato leaves only"}
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-white/75 md:flex">
            <a href="#features" className="transition-colors hover:text-white">{t.navFeatures}</a>
            <a href="#limits" className="transition-colors hover:text-white">{t.navLimits}</a>
            <a href="#coverage" className="transition-colors hover:text-white">{t.navCoverage}</a>
            <a
              href="tel:18001801551"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-300 hover:bg-emerald-500/20"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <span>1800-180-1551</span>
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageSelector value={lang} onChange={onChangeLang} />
            <button
              type="button"
              onClick={onStart}
              className="hidden min-h-[44px] cursor-pointer rounded-full bg-gradient-to-r from-[#2D6A4F] to-[#10B981] px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-[1.02] sm:inline-flex sm:items-center"
            >
              {t.launch}
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="hero-mesh grid-overlay relative">
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-8 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {t.badge}
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t.titleA}{" "}
              <span className="bg-gradient-to-r from-emerald-400 to-[#10B981] bg-clip-text text-transparent">
                {t.titleB}
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              {t.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStart}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-full bg-gradient-to-r from-[#2D6A4F] to-[#10B981] px-7 py-3 text-base font-bold text-white shadow-[0_0_24px_rgba(16,185,129,0.3)] transition-transform hover:scale-[1.02]"
              >
                {t.ctaPrimary}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
                </svg>
              </button>
              <a
                href="#limits"
                className="inline-flex min-h-[48px] items-center rounded-full border border-white/20 bg-white/5 px-6 py-3 text-base font-semibold text-white/90 transition-colors hover:bg-white/10"
              >
                {t.ctaSecondary}
              </a>
            </div>

            {/* 4 Honest Stats */}
            <div className="grid grid-cols-2 gap-5 border-t border-white/15 pt-6 sm:grid-cols-4">
              <div>
                <p className="font-mono text-2xl font-bold text-emerald-400">{t.stat1Val}</p>
                <p className="mt-1 text-sm text-white/75">{t.stat1Label}</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-emerald-400">{t.stat2Val}</p>
                <p className="mt-1 text-sm text-white/75">{t.stat2Label}</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-white">{t.stat3Val}</p>
                <p className="mt-1 text-sm text-white/75">{t.stat3Label}</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-emerald-400">{t.stat4Val}</p>
                <p className="mt-1 text-sm text-white/75">{t.stat4Label}</p>
              </div>
            </div>
          </div>

          {/* Sample Mockup Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-white/15 bg-[#0D1A14]/90 p-5 backdrop-blur-xl sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold tracking-wider text-white/80">
                    {t.showcaseTag}
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-white/75">
                    {t.sampleNotice}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  {t.exampleChip}
                </span>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2419] to-[#071210] ring-1 ring-white/10">
                  <div className="relative flex h-36 w-36 items-center justify-center">
                    <div className="absolute h-20 w-20 rounded-full bg-red-500/30 blur-2xl" />
                    <div className="absolute right-4 top-4 h-14 w-14 rounded-full bg-amber-500/40 blur-xl" />
                    <svg viewBox="0 0 120 120" className="relative h-32 w-32" aria-hidden="true">
                      <path d="M95 20 C60 22, 32 45, 25 90 C65 88, 92 62, 95 20 Z" fill="#2D6A4F" stroke="#6EE7B7" strokeWidth="1.2" />
                      <path d="M25 90 Q60 55 95 20" stroke="#A7F3D0" strokeWidth="1.2" fill="none" />
                      <circle cx="62" cy="52" r="12" fill="#EF4444" fillOpacity="0.5" />
                      <circle cx="62" cy="52" r="6" fill="#FDE047" fillOpacity="0.7" />
                      <circle cx="46" cy="70" r="8" fill="#F97316" fillOpacity="0.45" />
                    </svg>
                  </div>
                  <span className="absolute bottom-3 left-3 rounded-lg bg-black/70 px-2.5 py-1 font-mono text-xs text-white/85">
                    Grad-CAM Focus
                  </span>
                </div>

                <div className="flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div>
                      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-white/70">
                        {t.detectedLabel}
                      </p>
                      <p className="mt-1 text-xl font-bold text-white">{t.detectedDisease}</p>
                    </div>
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex justify-between text-sm">
                          <span className="font-semibold text-white">{t.pred1}</span>
                          <span className="font-mono font-bold text-emerald-400">84%</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                          <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-[#2D6A4F] to-emerald-400" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm text-white/75">
                          <span>{t.pred2}</span>
                          <span className="font-mono">11%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div className="h-full w-[11%] rounded-full bg-white/30" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                    <span className="font-mono text-xs font-semibold text-emerald-300">
                      {t.voiceTag}
                    </span>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/85">
                      {t.voiceSample}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "mic", title: t.f1Title, desc: t.f1Desc },
            { icon: "eye", title: t.f2Title, desc: t.f2Desc },
            { icon: "shield", title: t.f3Title, desc: t.f3Desc },
            { icon: "book", title: t.f4Title, desc: t.f4Desc },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                {f.icon === "mic" && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" x2="12" y1="19" y2="22" />
                  </svg>
                )}
                {f.icon === "eye" && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
                {f.icon === "shield" && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                )}
                {f.icon === "book" && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                  </svg>
                )}
              </div>
              <h2 className="mt-4 text-base font-bold text-white">{f.title}</h2>
              <p className="mt-2 text-base leading-relaxed text-white/75">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── LIMITS ── */}
      <section id="limits" className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.06] p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-white">{t.limitsTitle}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {t.limits.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-base leading-relaxed text-white/85">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── COVERAGE ── */}
      <section id="coverage" className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-white">{t.coverageTitle}</h2>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/80">
              {t.coverageMore}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {TOMATO_CLASSES.map((c) => (
              <div
                key={c.en}
                className="rounded-xl border border-white/10 bg-black/25 px-3.5 py-3"
              >
                <p className="text-sm font-semibold text-white">{c.en}</p>
                <p className="mt-0.5 text-sm text-emerald-300">{c.hi}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ── */}
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-white/15 bg-gradient-to-r from-[#0D1A14] to-[#122117] p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">{t.bannerTitle}</h2>
            <p className="text-base text-white/80">
              {t.helplineLabel}:{" "}
              <a href="tel:18001801551" className="font-mono font-semibold text-emerald-300 underline">
                1800-180-1551
              </a>
            </p>
          </div>
          <button
            type="button"
            onClick={onStart}
            className="min-h-[48px] shrink-0 cursor-pointer rounded-full bg-gradient-to-r from-[#2D6A4F] to-[#10B981] px-8 py-3 text-base font-bold text-white"
          >
            {t.bannerBtn}
          </button>
        </div>
      </section>

      <footer className="border-t border-white/10 py-6 text-center text-sm text-white/70">
        {t.footerNote}
      </footer>
    </div>
  );
}
