import { SUPPORTED_CROPS, TOTAL_CLASSES } from "../data/crops";
import LanguageSelector from "../components/LanguageSelector";
import type { Lang } from "../types";

const CROP_COUNT = SUPPORTED_CROPS.length;

const COPY = {
  en: {
    navWorkflow: "How it works",
    navAudience: "Who it's for",
    navCoverage: "Crops",
    launch: "Open Assistant →",
    badge: "Farming Made Simpler · Hindi & English",
    titleA: "A crop advisor in",
    titleB: "every farmer's voice",
    subtitle:
      "KisanVoice gives farmers clear leaf-check guidance by voice and photo in Hindi, Hinglish, or English—with Grad-CAM focus maps and 4-day local weather awareness.",
    ctaPrimary: "Check your crop, free →",
    ctaSecondary: "See supported crops →",
    stat1Val: `${CROP_COUNT}`,
    stat1Label: "Supported crops",
    stat2Val: `${TOTAL_CLASSES}`,
    stat2Label: "Leaf conditions",
    stat3Val: "EN + हिन्दी",
    stat3Label: "Voice & text",
    stat4Val: "4-Day",
    stat4Label: "Weather risk",
    audienceEyebrow: "WHO IT'S FOR",
    audienceTitle: "Built for everyone who grows our food",
    audiences: [
      {
        img: "/hero-farm.jpg",
        alt: "Farmer inspecting a crop leaf with a smartphone",
        tag: "FARMERS",
        title: "Free advice, any time",
        desc: "Speak naturally in Hindi, Hinglish, or English and snap a leaf photo to hear simple, practical next steps.",
      },
      {
        img: "/card-kvk.jpg",
        alt: "Farmers and extension worker inspecting crops together",
        tag: "FPOs AND KVKs",
        title: "Consistent field screening",
        desc: `Screen ${CROP_COUNT} crops (${TOTAL_CLASSES} leaf classes) with explainable Grad-CAM heatmaps and saved scan history.`,
      },
      {
        img: "/card-weather.jpg",
        alt: "Fresh green tomato leaves with morning dew",
        tag: "WEATHER-AWARE CARE",
        title: "Know risks before they spread",
        desc: "4-day local weather alerts highlight wet, humid or hot, dry days alongside extension-sourced guidance.",
      },
    ],
    howEyebrow: "HOW IT WORKS",
    howTitle: "Three simple steps in the field",
    steps: [
      {
        step: "01",
        title: "Speak or Type",
        desc: "Describe spots, curling, or yellowing in Hindi, Hinglish, or English.",
      },
      {
        step: "02",
        title: "Auto-Detect or Pick Crop",
        desc: "Leave on Auto-detect or pick your crop, then upload a clear daylight photo of one leaf.",
      },
      {
        step: "03",
        title: "Act with Clarity",
        desc: "Review the Grad-CAM focus area, listen to next steps, and check weather tips.",
      },
    ],
    coverageEyebrow: "CROP COVERAGE",
    coverageTitle: `${CROP_COUNT} crops ready today`,
    coverageSub: `${TOTAL_CLASSES} leaf conditions covered with bilingual guidance.`,
    coverageMore: "Expanding soon: Rice, Wheat, Cotton & more",
    classesWord: "classes",
    bannerTitle: "Ready to check your crop?",
    bannerSub: "Always confirm with your local agriculture officer or KVK before spraying.",
    bannerBtn: "Open KisanVoice →",
    helplineLabel: "Kisan Helpline",
    footerNote: "KisanVoice · Bilingual Voice + Leaf Vision Assistant",
  },
  hi: {
    navWorkflow: "कैसे काम करता है",
    navAudience: "किसके लिए",
    navCoverage: "फसलें",
    launch: "सहायक खोलें →",
    badge: "खेती को बनाएं आसान · हिंदी और अंग्रेज़ी",
    titleA: "हर किसान की आवाज़ में",
    titleB: "फसल सलाहकार",
    subtitle:
      "KisanVoice किसानों को हिंदी, हिंग्लिश या अंग्रेज़ी में आवाज़ और फोटो से पत्ती जांच, Grad-CAM हीटमैप और 4-दिन का स्थानीय मौसम अलर्ट देता है।",
    ctaPrimary: "मुफ़्त जांच शुरू करें →",
    ctaSecondary: "समर्थित फसलें देखें →",
    stat1Val: `${CROP_COUNT}`,
    stat1Label: "समर्थित फसलें",
    stat2Val: `${TOTAL_CLASSES}`,
    stat2Label: "पत्ती रोग वर्ग",
    stat3Val: "EN + हिन्दी",
    stat3Label: "आवाज़ और टेक्स्ट",
    stat4Val: "4-दिन",
    stat4Label: "मौसम अलर्ट",
    audienceEyebrow: "किसके लिए",
    audienceTitle: "अन्न उगाने वाले हर किसान के लिए",
    audiences: [
      {
        img: "/hero-farm.jpg",
        alt: "किसान खेत में पत्ते की फोटो लेते हुए",
        tag: "किसानों के लिए",
        title: "हर समय मुफ़्त सलाह",
        desc: "हिंदी, हिंग्लिश या अंग्रेज़ी में बोलकर पूछें और पत्ते की फोटो भेजकर सरल अगले कदम सुनें।",
      },
      {
        img: "/card-kvk.jpg",
        alt: "किसान और कृषि विशेषज्ञ खेत में जांच करते हुए",
        tag: "FPO और KVK",
        title: "स्पष्ट फील्ड स्क्रीनिंग",
        desc: `${CROP_COUNT} फसलों (${TOTAL_CLASSES} वर्गों) के लिए Grad-CAM हीटमैप और सहेजा गया जांच इतिहास।`,
      },
      {
        img: "/card-weather.jpg",
        alt: "ताज़ी हरी पत्तियां और सुबह की ओस",
        tag: "मौसम-आधारित देखभाल",
        title: "फैलने से पहले सतर्क रहें",
        desc: "4-दिन का स्थानीय मौसम अलर्ट नमी या गर्मी के जोखिम की जानकारी समय पर देता है।",
      },
    ],
    howEyebrow: "कैसे काम करता है",
    howTitle: "खेत में 3 सरल चरण",
    steps: [
      {
        step: "01",
        title: "बोलें या लिखें",
        desc: "हिंदी, हिंग्लिश या अंग्रेज़ी में दाग, पीलापन या मुड़ने के लक्षण बताएं।",
      },
      {
        step: "02",
        title: "फसल चुनें या स्वतः पहचान",
        desc: "स्वतः पहचान पर रखें या अपनी फसल चुनें, और दिन की रोशनी में एक पत्ते की साफ़ फोटो भेजें।",
      },
      {
        step: "03",
        title: "सही कदम उठाएं",
        desc: "Grad-CAM हीटमैप देखें, सलाह सुनें और मौसम जोखिम जांचें।",
      },
    ],
    coverageEyebrow: "फसल कवरेज",
    coverageTitle: `आज ${CROP_COUNT} फसलें तैयार`,
    coverageSub: `${TOTAL_CLASSES} पत्ती रोग वर्ग और द्विभाषी सलाह।`,
    coverageMore: "जल्द आ रही हैं: धान, गेहूं, कपास और अन्य",
    classesWord: "वर्ग",
    bannerTitle: "अपनी फसल की जांच के लिए तैयार?",
    bannerSub: "छिड़काव से पहले अपने नज़दीकी कृषि अधिकारी या KVK से सलाह ज़रूर लें।",
    bannerBtn: "सहायक खोलें →",
    helplineLabel: "किसान हेल्पलाइन",
    footerNote: "KisanVoice · द्विभाषी आवाज़ और पत्ती जांच सहायक",
  },
} as const;

export default function Home({
  lang,
  onChangeLang,
  onStart,
  onWeather,
  onFarms,
}: {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onStart: () => void;
  onWeather: () => void;
  onFarms?: () => void;
}) {
  const t = COPY[lang];

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-[#112218]">
      {/* ── FULL-BLEED PHOTOGRAPHIC HERO (with integrated transparent nav) ── */}
      <section className="relative min-h-[84vh] flex flex-col justify-between overflow-hidden bg-[#0D2B1D] text-white">
        {/* Background photograph + dark green atmospheric scrim */}
        <img
          src="/hero-field.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B2216]/90 via-[#0D2B1D]/70 to-[#0D2B1D]/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B2216] via-transparent to-[#0B2216]/60"
        />

        {/* Top Bar inside Hero */}
        <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#BEF264] text-[#0D2B1D] shadow-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">KisanVoice</span>
              <span className="block text-xs text-white/80">
                {CROP_COUNT} crops · {TOTAL_CLASSES} classes
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-7 text-sm font-medium text-white/90 md:flex">
            <a href="#workflow" className="transition-colors hover:text-[#BEF264]">{t.navWorkflow}</a>
            <a href="#audience" className="transition-colors hover:text-[#BEF264]">{t.navAudience}</a>
            <a href="#coverage" className="transition-colors hover:text-[#BEF264]">{t.navCoverage}</a>
            <button
              type="button"
              onClick={onWeather}
              className="cursor-pointer transition-colors hover:text-[#BEF264]"
            >
              {lang === "hi" ? "मौसम" : "Weather"}
            </button>
            {onFarms && (
              <button
                type="button"
                onClick={onFarms}
                className="cursor-pointer transition-colors hover:text-[#BEF264]"
              >
                {lang === "hi" ? "मेरे खेत" : "My Farms"}
              </button>
            )}
            <a
              href="tel:18001801551"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[#BEF264] hover:underline"
            >
              1800-180-1551
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {onFarms && (
              <button
                type="button"
                onClick={onFarms}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 md:hidden"
              >
                {lang === "hi" ? "मेरे खेत" : "My Farms"}
              </button>
            )}
            <LanguageSelector value={lang} onChange={onChangeLang} />
            <button
              type="button"
              onClick={onStart}
              className="hidden min-h-[44px] cursor-pointer rounded-full bg-[#BEF264] px-5 py-2 text-sm font-bold text-[#0D2B1D] transition-all hover:bg-[#D9F99D] hover:-translate-y-0.5 sm:inline-flex sm:items-center"
            >
              {t.launch}
            </button>
          </div>
        </header>

        {/* Hero Copy */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-8 lg:py-20">
          <div className="animate-fade-up max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
              {t.badge}
            </span>

            <h1 className="animate-fade-up delay-1 text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {t.titleA}
              <br />
              {t.titleB}
            </h1>

            <p className="animate-fade-up delay-2 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {t.subtitle}
            </p>

            <div className="animate-fade-up delay-3 flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onStart}
                className="min-h-[50px] cursor-pointer rounded-full bg-[#BEF264] px-7 py-3.5 text-base font-bold text-[#0D2B1D] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D9F99D] active:scale-[0.98]"
              >
                {t.ctaPrimary}
              </button>
              <button
                type="button"
                onClick={onWeather}
                className="inline-flex min-h-[50px] cursor-pointer items-center rounded-full border border-white/35 bg-white/5 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-xs transition-all hover:bg-white/15"
              >
                {lang === "hi" ? "स्थानीय मौसम देखें →" : "Check local weather →"}
              </button>
            </div>
          </div>

          {/* Bottom Stats Bar over Hero */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/20 pt-6 sm:grid-cols-4 max-w-3xl">
            <div>
              <p className="font-mono text-2xl font-bold text-[#BEF264]">{t.stat1Val}</p>
              <p className="mt-0.5 text-sm text-white/80">{t.stat1Label}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[#BEF264]">{t.stat2Val}</p>
              <p className="mt-0.5 text-sm text-white/80">{t.stat2Label}</p>
            </div>
            <div>
              <p className="font-mono text-xl font-bold text-white">{t.stat3Val}</p>
              <p className="mt-0.5 text-sm text-white/80">{t.stat3Label}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[#BEF264]">{t.stat4Val}</p>
              <p className="mt-0.5 text-sm text-white/80">{t.stat4Label}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── WHO IT'S FOR (Full-bleed Deep Forest Green Band with 3 Photo Cards) ── */}
      <section id="audience" className="bg-[#0D2B1D] py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#BEF264]">
            {t.audienceEyebrow}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {t.audienceTitle}
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {t.audiences.map((a) => (
              <div
                key={a.tag}
                className="group overflow-hidden rounded-2xl bg-[#133826] transition-transform duration-300 hover:-translate-y-1.5"
              >
                <div className="overflow-hidden">
                  <img
                    src={a.img}
                    alt={a.alt}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                </div>
                <div className="p-6 space-y-2.5">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#BEF264]">
                    {a.tag}
                  </p>
                  <h3 className="text-xl font-bold text-white">{a.title}</h3>
                  <p className="text-base leading-relaxed text-white/80">{a.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS (Warm Cream Band) ── */}
      <section id="workflow" className="bg-[#F9F7F2] py-16 sm:py-20 border-b border-[#E7E2D8]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
            {t.howEyebrow}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#112218] sm:text-4xl">
            {t.howTitle}
          </h2>

          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {t.steps.map((s) => (
              <div
                key={s.step}
                className="group border-l-2 border-[#C8C1B2] pl-5 space-y-2 transition-all duration-200 hover:border-[#0D2B1D] hover:pl-6"
              >
                <span className="font-mono text-sm font-bold text-[#2D6A4F]">{s.step}</span>
                <h3 className="text-xl font-bold text-[#112218]">{s.title}</h3>
                <p className="text-base leading-relaxed text-[#3F4E45]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CROP COVERAGE (Clean White Band, Hairline List) ── */}
      <section id="coverage" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
                {t.coverageEyebrow}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#112218] sm:text-4xl">
                {t.coverageTitle}
              </h2>
              <p className="mt-2 text-base text-[#3F4E45]">{t.coverageSub}</p>
            </div>
            <p className="text-sm font-semibold text-[#B45309]">{t.coverageMore}</p>
          </div>

          <div className="mt-10 grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_CROPS.map((c) => (
              <div
                key={c.id}
                className="group flex items-baseline justify-between border-b border-[#E7E2D8] py-4 px-2 -mx-2 rounded-lg transition-all duration-200 hover:bg-[#F9F7F2] hover:px-3"
              >
                <p className="text-base font-semibold text-[#112218]">
                  {c.en} <span className="font-normal text-[#2D6A4F]">· {c.hi}</span>
                </p>
                <span className="font-mono text-xs font-medium text-[#4F5D54] group-hover:text-[#0D2B1D]">
                  {c.classes} {t.classesWord}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ── */}
      <section className="bg-[#0D2B1D] py-16 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.bannerTitle}</h2>
            <p className="text-base text-white/85">{t.bannerSub}</p>
            <p className="text-sm text-[#BEF264]">
              {t.helplineLabel}:{" "}
              <a href="tel:18001801551" className="font-mono font-semibold underline">
                1800-180-1551
              </a>
            </p>
          </div>
          <button
            type="button"
            onClick={onStart}
            className="min-h-[50px] shrink-0 cursor-pointer rounded-full bg-[#BEF264] px-8 py-3.5 text-base font-bold text-[#0D2B1D] transition-all hover:-translate-y-0.5 hover:bg-[#D9F99D]"
          >
            {t.bannerBtn}
          </button>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#091F14] py-6 text-center text-sm text-white/75">
        {t.footerNote}
      </footer>
    </div>
  );
}
