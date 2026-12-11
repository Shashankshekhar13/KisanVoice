import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import LanguageSelector from "../components/LanguageSelector";
import {
  archiveFarm,
  completeCropCycle,
  createCropCycle,
  createFarm,
  createPlot,
  FarmApiError,
  fetchCropCatalog,
  fetchCurrentFarmer,
  fetchFarmHistory,
  fetchFarms,
  getAuthToken,
  loginFarmer,
  logoutFarmer,
  registerFarmer,
  setAuthToken,
} from "../services/farmApi";
import type {
  CropCatalogItem,
  CropCycleRecord,
  CropSeason,
  FarmHistoryData,
  FarmRecord,
  FarmerUser,
  IrrigationType,
  Lang,
  SoilType,
} from "../types";

const SOIL_TYPES: { id: SoilType; en: string; hi: string }[] = [
  { id: "black", en: "Black", hi: "काली" },
  { id: "alluvial", en: "Alluvial", hi: "जलोढ़" },
  { id: "red", en: "Red", hi: "लाल" },
  { id: "loamy", en: "Loamy", hi: "दोमट" },
  { id: "sandy", en: "Sandy", hi: "रेतीली" },
  { id: "laterite", en: "Laterite", hi: "लैटेराइट" },
  { id: "other", en: "Other", hi: "अन्य" },
];

const IRRIGATION_TYPES: { id: IrrigationType; en: string; hi: string }[] = [
  { id: "drip", en: "Drip", hi: "टपक (ड्रिप)" },
  { id: "sprinkler", en: "Sprinkler", hi: "फव्वारा" },
  { id: "canal", en: "Canal", hi: "नहर" },
  { id: "borewell", en: "Borewell", hi: "बोरवेल" },
  { id: "rainfed", en: "Rainfed", hi: "वर्षा आधारित" },
  { id: "other", en: "Other", hi: "अन्य" },
];

const SEASONS: { id: CropSeason; en: string; hi: string }[] = [
  { id: "kharif", en: "Kharif", hi: "खरीफ" },
  { id: "rabi", en: "Rabi", hi: "रबी" },
  { id: "zaid", en: "Zaid", hi: "जायद" },
  { id: "perennial", en: "Perennial", hi: "बारहमासी" },
];

function formatDate(iso?: string): string {
  if (!iso) return "—";
  return iso.slice(0, 10);
}

function formatArea(acres: number, hi: boolean): string {
  if (hi) return `${acres} एकड़`;
  return `${acres} ${acres === 1 ? "acre" : "acres"}`;
}

function statusBadge(status: CropCycleRecord["status"], lang: Lang) {
  const map = {
    active: {
      cls: "bg-[#EAF4EE] text-[#1B4332]",
      en: "Active",
      hi: "सक्रिय",
    },
    completed: {
      cls: "bg-[#EDE9DF] text-[#3F4E45]",
      en: "Completed",
      hi: "पूर्ण",
    },
    planned: {
      cls: "bg-[#FEF3C7] text-[#78350F]",
      en: "Planned",
      hi: "नियोजित",
    },
    failed: {
      cls: "bg-[#FEE2E2] text-[#991B1B]",
      en: "Failed",
      hi: "विफल",
    },
  }[status];
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${map.cls}`}>
      {map[lang]}
    </span>
  );
}

export default function Farms({
  lang,
  onChangeLang,
  onBack,
  onOpenAssistant,
  onOpenWeather,
  initialFarmId,
  onSelectFarmId,
}: {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onBack: () => void;
  onOpenAssistant: () => void;
  onOpenWeather: () => void;
  initialFarmId: string | null;
  onSelectFarmId: (farmId: string | null) => void;
}) {
  const hi = lang === "hi";

  const [user, setUser] = useState<FarmerUser | null>(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getAuthToken()));
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Auth form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");

  // Catalog & Farms list
  const [crops, setCrops] = useState<CropCatalogItem[]>([]);
  const [cropsLoading, setCropsLoading] = useState(false);
  const [cropsError, setCropsError] = useState<string | null>(null);

  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [farmsLoading, setFarmsLoading] = useState(false);
  const [farmsError, setFarmsError] = useState<string | null>(null);

  // Create Farm form
  const [showCreateFarm, setShowCreateFarm] = useState(false);
  const [farmName, setFarmName] = useState("");
  const [farmPlace, setFarmPlace] = useState("");
  const [farmDistrict, setFarmDistrict] = useState("");
  const [farmState, setFarmState] = useState("");
  const [farmArea, setFarmArea] = useState("");
  const [soilType, setSoilType] = useState<SoilType | "">("");
  const [irrigationType, setIrrigationType] = useState<IrrigationType | "">("");
  const [farmBusy, setFarmBusy] = useState(false);
  const [farmFormError, setFarmFormError] = useState<string | null>(null);

  // Selected Farm Detail (controlled by parent URL hash)
  const selectedFarmId = initialFarmId;
  const [detail, setDetail] = useState<FarmHistoryData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Add Plot form
  const [plotName, setPlotName] = useState("");
  const [plotArea, setPlotArea] = useState("");
  const [plotBusy, setPlotBusy] = useState(false);
  const [plotError, setPlotError] = useState<string | null>(null);

  // Add Crop Cycle state (per plot)
  const [plantingPlotId, setPlantingPlotId] = useState<string | null>(null);
  const [cycleCropId, setCycleCropId] = useState("");
  const [cycleVariety, setCycleVariety] = useState("");
  const [cycleSeason, setCycleSeason] = useState<CropSeason | "">("kharif");
  const [sowingDate, setSowingDate] = useState("");
  const [expectedHarvestDate, setExpectedHarvestDate] = useState("");
  const [cycleBusy, setCycleBusy] = useState(false);
  const [cycleError, setCycleError] = useState<string | null>(null);

  const [completingCycleId, setCompletingCycleId] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const cropById = useMemo(() => {
    const map = new Map<string, CropCatalogItem>();
    for (const c of crops) map.set(c.cropId, c);
    return map;
  }, [crops]);

  const selectFarm = useCallback(
    (farmId: string | null) => {
      onSelectFarmId(farmId);
      setActionNotice(null);
      setDetailError(null);
      setPlotError(null);
      setCycleError(null);
      setPlantingPlotId(null);
      setConfirmArchive(false);
    },
    [onSelectFarmId],
  );

  // Restore session on load
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    fetchCurrentFarmer()
      .then((u) => setUser(u))
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const loadFarms = useCallback(async () => {
    setFarmsLoading(true);
    setFarmsError(null);
    try {
      const list = await fetchFarms(includeArchived);
      setFarms(list);
    } catch (e) {
      if (e instanceof FarmApiError && e.status === 401) {
        setAuthToken(null);
        setUser(null);
        return;
      }
      setFarmsError(e instanceof Error ? e.message : "Could not load farms.");
    } finally {
      setFarmsLoading(false);
    }
  }, [includeArchived]);

  const loadDetail = useCallback(async (farmId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const data = await fetchFarmHistory(farmId);
      setDetail(data);
    } catch (e) {
      if (e instanceof FarmApiError && e.status === 401) {
        setAuthToken(null);
        setUser(null);
        return;
      }
      setDetail(null);
      setDetailError(e instanceof Error ? e.message : "Could not load farm details.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchCropCatalog()
      .then((list) => {
        if (!cancelled) {
          setCrops(list);
          setCropsError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setCropsError(e instanceof Error ? e.message : "Could not load crops.");
        }
      })
      .finally(() => {
        if (!cancelled) setCropsLoading(false);
      });

    fetchFarms(includeArchived)
      .then((list) => {
        if (!cancelled) {
          setFarms(list);
          setFarmsError(null);
        }
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof FarmApiError && e.status === 401) {
          setAuthToken(null);
          setUser(null);
          return;
        }
        setFarmsError(e instanceof Error ? e.message : "Could not load farms.");
      })
      .finally(() => {
        if (!cancelled) setFarmsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, includeArchived]);

  useEffect(() => {
    if (!user || !selectedFarmId) return;
    let cancelled = false;
    fetchFarmHistory(selectedFarmId)
      .then((data) => {
        if (!cancelled) {
          setDetail(data);
          setDetailError(null);
        }
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof FarmApiError && e.status === 401) {
          setAuthToken(null);
          setUser(null);
          return;
        }
        setDetail(null);
        setDetailError(e instanceof Error ? e.message : "Could not load farm details.");
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, selectedFarmId]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError(hi ? "कृपया सही ईमेल पता दर्ज करें।" : "Please enter a valid email address.");
      return;
    }

    if (authMode === "register") {
      if (fullName.trim().length < 2) {
        setAuthError(hi ? "कृपया पूरा नाम दर्ज करें।" : "Please enter your full name (at least 2 characters).");
        return;
      }
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        setAuthError(
          hi
            ? "पासवर्ड कम से कम 8 अक्षर का हो और उसमें अक्षर व अंक दोनों हों।"
            : "Password must be at least 8 characters and include a letter and a number.",
        );
        return;
      }
    } else if (!password) {
      setAuthError(hi ? "कृपया पासवर्ड दर्ज करें।" : "Please enter your password.");
      return;
    }

    setAuthBusy(true);
    try {
      const res =
        authMode === "register"
          ? await registerFarmer({
              fullName: fullName.trim(),
              email: trimmedEmail,
              password,
              preferredLanguage: lang,
              village: village.trim() || undefined,
              district: district.trim() || undefined,
              state: stateName.trim() || undefined,
            })
          : await loginFarmer({ email: trimmedEmail, password });
      setUser(res.user);
      setPassword("");
      setAuthError(null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await logoutFarmer();
    setUser(null);
    setFarms([]);
    setDetail(null);
    selectFarm(null);
    setPassword("");
    setAuthMode("login");
  }

  async function handleCreateFarm(e: FormEvent) {
    e.preventDefault();
    setFarmFormError(null);
    if (!farmName.trim()) {
      setFarmFormError(hi ? "खेत का नाम ज़रूरी है।" : "Farm name is required.");
      return;
    }
    if (!farmPlace.trim()) {
      setFarmFormError(hi ? "गांव या शहर का नाम ज़रूरी है।" : "Place name is required.");
      return;
    }
    const parsedArea = farmArea.trim() ? Number(farmArea) : undefined;
    if (parsedArea !== undefined && (Number.isNaN(parsedArea) || parsedArea < 0)) {
      setFarmFormError(hi ? "क्षेत्रफल 0 या उससे अधिक होना चाहिए।" : "Area must be 0 or greater.");
      return;
    }

    setFarmBusy(true);
    try {
      const created = await createFarm({
        name: farmName.trim(),
        location: {
          place: farmPlace.trim(),
          district: farmDistrict.trim() || undefined,
          state: farmState.trim() || undefined,
        },
        totalAreaAcres: parsedArea,
        soilType: soilType || undefined,
        irrigationType: irrigationType || undefined,
      });
      setFarmName("");
      setFarmPlace("");
      setFarmDistrict("");
      setFarmState("");
      setFarmArea("");
      setSoilType("");
      setIrrigationType("");
      setShowCreateFarm(false);
      await loadFarms();
      selectFarm(created._id);
    } catch (err) {
      setFarmFormError(err instanceof Error ? err.message : "Could not create farm.");
    } finally {
      setFarmBusy(false);
    }
  }

  async function handleAddPlot(e: FormEvent) {
    e.preventDefault();
    if (!selectedFarmId) return;
    setPlotError(null);
    if (!plotName.trim()) {
      setPlotError(hi ? "प्लॉट का नाम ज़रूरी है।" : "Plot name is required.");
      return;
    }
    const parsedArea = plotArea.trim() ? Number(plotArea) : undefined;
    if (parsedArea !== undefined && (Number.isNaN(parsedArea) || parsedArea < 0)) {
      setPlotError(hi ? "क्षेत्रफल 0 या उससे अधिक होना चाहिए।" : "Area must be 0 or greater.");
      return;
    }

    setPlotBusy(true);
    try {
      await createPlot(selectedFarmId, {
        name: plotName.trim(),
        areaAcres: parsedArea,
      });
      setPlotName("");
      setPlotArea("");
      setActionNotice(hi ? "प्लॉट जोड़ा गया।" : "Plot added.");
      await loadDetail(selectedFarmId);
    } catch (err) {
      setPlotError(err instanceof Error ? err.message : "Could not add plot.");
    } finally {
      setPlotBusy(false);
    }
  }

  async function handlePlantCrop(e: FormEvent, plotId: string) {
    e.preventDefault();
    if (!selectedFarmId) return;
    setCycleError(null);

    if (!cycleCropId) {
      setCycleError(hi ? "कृपया फसल चुनें।" : "Please select a crop.");
      return;
    }
    if (!sowingDate) {
      setCycleError(hi ? "कृपया बुवाई की तारीख चुनें।" : "Please enter a sowing date.");
      return;
    }
    if (expectedHarvestDate && expectedHarvestDate < sowingDate) {
      setCycleError(
        hi
          ? "अनुमानित कटाई की तारीख बुवाई से पहले नहीं हो सकती।"
          : "Expected harvest date cannot be before the sowing date.",
      );
      return;
    }

    setCycleBusy(true);
    try {
      await createCropCycle(plotId, {
        cropId: cycleCropId,
        variety: cycleVariety.trim() || undefined,
        season: cycleSeason || undefined,
        sowingDate,
        expectedHarvestDate: expectedHarvestDate || undefined,
      });
      setPlantingPlotId(null);
      setCycleCropId("");
      setCycleVariety("");
      setSowingDate("");
      setExpectedHarvestDate("");
      setActionNotice(hi ? "फसल चक्र सहेजा गया।" : "Crop cycle saved.");
      await loadDetail(selectedFarmId);
    } catch (err) {
      setCycleError(err instanceof Error ? err.message : "Could not save crop cycle.");
    } finally {
      setCycleBusy(false);
    }
  }

  async function handleCompleteCycle(cycleId: string) {
    if (!selectedFarmId) return;
    setCompletingCycleId(cycleId);
    setCycleError(null);
    try {
      await completeCropCycle(cycleId);
      setActionNotice(hi ? "फसल चक्र पूर्ण किया गया।" : "Crop cycle marked as completed.");
      await loadDetail(selectedFarmId);
    } catch (err) {
      setCycleError(err instanceof Error ? err.message : "Could not complete cycle.");
    } finally {
      setCompletingCycleId(null);
    }
  }

  async function handleArchiveFarm() {
    if (!selectedFarmId) return;
    setFarmBusy(true);
    setDetailError(null);
    try {
      await archiveFarm(selectedFarmId);
      setConfirmArchive(false);
      setActionNotice(hi ? "खेत संग्रह (आर्काइव) किया गया।" : "Farm archived. History is preserved.");
      await Promise.all([loadFarms(), loadDetail(selectedFarmId)]);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Could not archive farm.");
    } finally {
      setFarmBusy(false);
    }
  }

  const selectedCropInfo = cycleCropId ? cropById.get(cycleCropId) : undefined;

  return (
    <div className="relative min-h-screen text-[#112218]">
      {/* Atmospheric farming background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#EFECE2]">
        <img
          src="/hero-field.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-30 scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#F4F2EA]/78 via-[#F4F2EA]/68 to-[#DCE7DF]/82"
        />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DFDAD0]/90 bg-[#F9F7F2]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={selectedFarmId && user ? () => selectFarm(null) : onBack}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-full border border-[#D4CEC0] bg-white px-3.5 text-sm font-semibold text-[#112218] hover:bg-[#EFECE4]"
            >
              ← {selectedFarmId && user ? (hi ? "खेत सूची" : "Farms") : hi ? "होम" : "Home"}
            </button>
            <div>
              <h1 className="text-base font-extrabold leading-tight text-[#112218]">
                {hi ? "मेरे खेत" : "My Farms"}
              </h1>
              {user && (
                <p className="text-xs text-[#4F5D54]">{user.fullName}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="hidden min-h-[40px] cursor-pointer rounded-full border border-[#D4CEC0] bg-white px-3.5 text-xs font-semibold text-[#1B4332] hover:bg-[#EAF4EE] sm:inline-flex sm:items-center"
            >
              {hi ? "सहायक" : "Assistant"}
            </button>
            <button
              type="button"
              onClick={onOpenWeather}
              className="hidden min-h-[40px] cursor-pointer rounded-full border border-[#D4CEC0] bg-white px-3.5 text-xs font-semibold text-[#1B4332] hover:bg-[#EAF4EE] sm:inline-flex sm:items-center"
            >
              {hi ? "मौसम" : "Weather"}
            </button>
            <LanguageSelector value={lang} onChange={onChangeLang} />
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[40px] cursor-pointer rounded-full border border-[#D4CEC0] bg-white px-3 text-xs font-semibold text-[#7F1D1D] hover:bg-[#FEE2E2]"
              >
                {hi ? "लॉग आउट" : "Logout"}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
        {/* Session Restore Loading */}
        {authChecking && (
          <div className="rounded-2xl border border-[#DFDAD0] bg-white p-8 text-center text-sm text-[#4F5D54]">
            {hi ? "सत्र की जाँच हो रही है…" : "Checking your session…"}
          </div>
        )}

        {/* Auth View */}
        {!authChecking && !user && (
          <div className="mx-auto max-w-md rounded-2xl border border-[#DFDAD0] bg-white p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-[#112218]">
                {authMode === "login"
                  ? hi
                    ? "किसान लॉग इन"
                    : "Farmer Login"
                  : hi
                    ? "नया किसान खाता"
                    : "Create Farmer Account"}
              </h2>
              <p className="mt-1 text-sm text-[#4F5D54]">
                {hi
                  ? "अपने खेत, प्लॉट और फसलों का रिकॉर्ड रखने के लिए लॉग इन करें।"
                  : "Sign in to manage your farms, plots, and seasonal crop cycles."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EDE9DF] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError(null);
                }}
                className={`min-h-[40px] cursor-pointer rounded-lg text-sm font-semibold transition-all ${
                  authMode === "login"
                    ? "bg-[#1B4332] text-white shadow-xs"
                    : "text-[#3F4E45]"
                }`}
              >
                {hi ? "लॉग इन" : "Login"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError(null);
                }}
                className={`min-h-[40px] cursor-pointer rounded-lg text-sm font-semibold transition-all ${
                  authMode === "register"
                    ? "bg-[#1B4332] text-white shadow-xs"
                    : "text-[#3F4E45]"
                }`}
              >
                {hi ? "पंजीकरण" : "Register"}
              </button>
            </div>

            {authError && (
              <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === "register" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                    {hi ? "पूरा नाम *" : "Full name *"}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={hi ? "जैसे: रमेश पाटिल" : "e.g. Ramesh Patil"}
                    className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                    required
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                  {hi ? "ईमेल *" : "Email *"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                  {hi ? "पासवर्ड *" : "Password *"}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === "register" ? (hi ? "कम से कम 8 अक्षर (अक्षर + अंक)" : "Min 8 chars (letter + number)") : "••••••••"}
                  className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                  required
                />
              </div>

              {authMode === "register" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "गांव" : "Village"}
                    </label>
                    <input
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "जिला" : "District"}
                    </label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "राज्य" : "State"}
                    </label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] cursor-pointer rounded-xl bg-[#1B4332] px-4 text-sm font-bold text-white transition-colors hover:bg-[#2D6A4F] disabled:opacity-50"
              >
                {authBusy
                  ? hi
                    ? "कृपया प्रतीक्षा करें…"
                    : "Please wait…"
                  : authMode === "login"
                    ? hi
                      ? "लॉग इन करें"
                      : "Log in"
                    : hi
                      ? "खाता बनाएं"
                      : "Create account"}
              </button>
            </form>

            <p className="text-center text-xs text-[#4F5D54]">
              {hi
                ? "बिना लॉग इन के भी आप पत्ती जांच सहायक और मौसम का उपयोग कर सकते हैं।"
                : "You can still use the Voice & Leaf Assistant and Weather without logging in."}
            </p>
          </div>
        )}

        {/* Farm List View */}
        {!authChecking && user && !selectedFarmId && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold text-[#112218]">
                  {hi ? "आपके खेत" : "Your Farms"}
                </h2>
                <p className="text-sm text-[#4F5D54]">
                  {hi
                    ? "खेत चुनकर प्लॉट जोड़ें और फसल चक्र सहेजें।"
                    : "Select a farm to add plots and record seasonal crop cycles."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateFarm((v) => !v);
                  setFarmFormError(null);
                }}
                className="min-h-[44px] cursor-pointer rounded-full bg-[#1B4332] px-5 text-sm font-bold text-white hover:bg-[#2D6A4F]"
              >
                {showCreateFarm
                  ? hi
                    ? "बंद करें"
                    : "Close"
                  : hi
                    ? "+ नया खेत"
                    : "+ Create Farm"}
              </button>
            </div>

            {showCreateFarm && (
              <form
                onSubmit={handleCreateFarm}
                className="rounded-2xl border border-[#DFDAD0] bg-white p-5 shadow-sm space-y-4"
              >
                <h3 className="text-base font-bold text-[#112218]">
                  {hi ? "नया खेत जोड़ें" : "Create New Farm"}
                </h3>
                {farmFormError && (
                  <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
                    {farmFormError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "खेत का नाम *" : "Farm name *"}
                    </label>
                    <input
                      type="text"
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      placeholder={hi ? "जैसे: हरित खेत" : "e.g. Green Valley Farm"}
                      className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "गांव / शहर *" : "Place / Village *"}
                    </label>
                    <input
                      type="text"
                      value={farmPlace}
                      onChange={(e) => setFarmPlace(e.target.value)}
                      placeholder={hi ? "जैसे: बारामती" : "e.g. Baramati"}
                      className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "जिला" : "District"}
                    </label>
                    <input
                      type="text"
                      value={farmDistrict}
                      onChange={(e) => setFarmDistrict(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "राज्य" : "State"}
                    </label>
                    <input
                      type="text"
                      value={farmState}
                      onChange={(e) => setFarmState(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                      {hi ? "कुल क्षेत्रफल (एकड़)" : "Total area (acres)"}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={farmArea}
                      onChange={(e) => setFarmArea(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                        {hi ? "मिट्टी" : "Soil"}
                      </label>
                      <select
                        value={soilType}
                        onChange={(e) => setSoilType(e.target.value as SoilType | "")}
                        className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-2.5 text-sm"
                      >
                        <option value="">{hi ? "चुनें" : "Select"}</option>
                        {SOIL_TYPES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#3F4E45]">
                        {hi ? "सिंचाई" : "Irrigation"}
                      </label>
                      <select
                        value={irrigationType}
                        onChange={(e) => setIrrigationType(e.target.value as IrrigationType | "")}
                        className="w-full min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-2.5 text-sm"
                      >
                        <option value="">{hi ? "चुनें" : "Select"}</option>
                        {IRRIGATION_TYPES.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateFarm(false)}
                    className="min-h-[42px] cursor-pointer rounded-xl border border-[#D4CEC0] px-4 text-sm font-semibold text-[#3F4E45]"
                  >
                    {hi ? "रद्द करें" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={farmBusy}
                    className="min-h-[42px] cursor-pointer rounded-xl bg-[#1B4332] px-5 text-sm font-bold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                  >
                    {farmBusy ? (hi ? "सहेज रहा है…" : "Saving…") : hi ? "खेत सहेजें" : "Save Farm"}
                  </button>
                </div>
              </form>
            )}

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4F5D54]">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
              {hi ? "संग्रहित (आर्काइव) खेत भी दिखाएं" : "Show archived farms"}
            </label>

            {farmsLoading && (
              <div className="rounded-2xl border border-[#DFDAD0] bg-white p-8 text-center text-sm text-[#4F5D54]">
                {hi ? "खेत लोड हो रहे हैं…" : "Loading your farms…"}
              </div>
            )}

            {!farmsLoading && farmsError && (
              <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B] space-y-3">
                <p>{farmsError}</p>
                <button
                  type="button"
                  onClick={() => void loadFarms()}
                  className="cursor-pointer rounded-lg bg-[#991B1B] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  {hi ? "पुनः प्रयास करें" : "Retry"}
                </button>
              </div>
            )}

            {!farmsLoading && !farmsError && farms.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#CFC8B8] bg-white/80 p-8 text-center space-y-2">
                <p className="text-base font-bold text-[#112218]">
                  {hi ? "अभी कोई खेत नहीं जोड़ा गया है।" : "No farms yet."}
                </p>
                <p className="text-sm text-[#4F5D54]">
                  {hi
                    ? "ऊपर '+ नया खेत' दबाकर अपना पहला खेत बनाएं।"
                    : "Tap '+ Create Farm' above to add your first farm."}
                </p>
              </div>
            )}

            {!farmsLoading && !farmsError && farms.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {farms.map((farm) => (
                  <button
                    key={farm._id}
                    type="button"
                    onClick={() => selectFarm(farm._id)}
                    className="cursor-pointer rounded-2xl border border-[#DFDAD0] bg-white p-5 text-left shadow-2xs transition-all hover:border-[#2D6A4F] hover:shadow-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#112218]">{farm.name}</h3>
                      {farm.isArchived && (
                        <span className="rounded-full bg-[#EDE9DF] px-2.5 py-0.5 text-xs font-semibold text-[#5A655D]">
                          {hi ? "आर्काइव" : "Archived"}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#4F5D54]">
                      {[farm.location.place, farm.location.district, farm.location.state]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-xs text-[#2D6A4F]">
                      {farm.totalAreaAcres !== undefined && (
                        <span className="rounded-lg bg-[#EAF4EE] px-2 py-0.5 font-medium">
                          {formatArea(farm.totalAreaAcres, hi)}
                        </span>
                      )}
                      {farm.soilType && (
                        <span className="rounded-lg bg-[#FAF8F3] border border-[#E6E1D6] px-2 py-0.5 text-[#3F4E45]">
                          {SOIL_TYPES.find((s) => s.id === farm.soilType)?.[lang] ?? farm.soilType}
                        </span>
                      )}
                      {farm.irrigationType && (
                        <span className="rounded-lg bg-[#FAF8F3] border border-[#E6E1D6] px-2 py-0.5 text-[#3F4E45]">
                          {IRRIGATION_TYPES.find((i) => i.id === farm.irrigationType)?.[lang] ?? farm.irrigationType}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Farm Detail View */}
        {!authChecking && user && selectedFarmId && (
          <div className="space-y-5">
            {actionNotice && (
              <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-2.5 text-sm font-medium text-[#166534]">
                {actionNotice}
              </div>
            )}

            {detailLoading && (
              <div className="rounded-2xl border border-[#DFDAD0] bg-white p-8 text-center text-sm text-[#4F5D54]">
                {hi ? "खेत का विवरण लोड हो रहा है…" : "Loading farm details…"}
              </div>
            )}

            {!detailLoading && detailError && (
              <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B] space-y-3">
                <p>{detailError}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void loadDetail(selectedFarmId)}
                    className="cursor-pointer rounded-lg bg-[#991B1B] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    {hi ? "पुनः प्रयास करें" : "Retry"}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectFarm(null)}
                    className="cursor-pointer rounded-lg border border-[#991B1B]/40 px-3.5 py-2 text-xs font-semibold text-[#991B1B]"
                  >
                    {hi ? "खेत सूची पर लौटें" : "Back to Farms"}
                  </button>
                </div>
              </div>
            )}

            {!detailLoading && detail && (
              <>
                {/* Farm Header Card */}
                <div className="rounded-2xl border border-[#DFDAD0] bg-white p-5 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-2xl font-extrabold text-[#112218]">
                          {detail.farm.name}
                        </h2>
                        {detail.farm.isArchived && (
                          <span className="rounded-full bg-[#EDE9DF] px-2.5 py-0.5 text-xs font-semibold text-[#5A655D]">
                            {hi ? "आर्काइव" : "Archived"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#4F5D54]">
                        {[
                          detail.farm.location.place,
                          detail.farm.location.district,
                          detail.farm.location.state,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                        {detail.farm.totalAreaAcres !== undefined
                          ? ` · ${formatArea(detail.farm.totalAreaAcres, hi)}`
                          : ""}
                      </p>
                    </div>

                    {!detail.farm.isArchived && (
                      confirmArchive ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={farmBusy}
                            onClick={handleArchiveFarm}
                            className="min-h-[38px] cursor-pointer rounded-lg bg-[#991B1B] px-3 text-xs font-semibold text-white"
                          >
                            {hi ? "हाँ, आर्काइव करें" : "Confirm Archive"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmArchive(false)}
                            className="min-h-[38px] cursor-pointer rounded-lg border border-[#D4CEC0] px-3 text-xs font-semibold"
                          >
                            {hi ? "रद्द" : "Cancel"}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmArchive(true)}
                          className="min-h-[38px] cursor-pointer rounded-full border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-xs font-semibold text-[#5A655D] hover:bg-[#EDE9DF]"
                        >
                          {hi ? "खेत आर्काइव करें" : "Archive Farm"}
                        </button>
                      )
                    )}
                  </div>

                  {detail.farm.isArchived && (
                    <p className="rounded-xl border border-[#F59E0B]/35 bg-[#FEF3C7] px-3.5 py-2 text-xs text-[#78350F]">
                      {hi
                        ? "यह खेत आर्काइव किया जा चुका है। पुराना इतिहास सुरक्षित है, लेकिन नए प्लॉट या फसल चक्र नहीं जोड़े जा सकते।"
                        : "This farm is archived. Historical plots and crop cycles are preserved, but new plots or cycles cannot be added."}
                    </p>
                  )}
                </div>

                {/* Add Plot Form */}
                {!detail.farm.isArchived && (
                  <form
                    onSubmit={handleAddPlot}
                    className="rounded-2xl border border-[#DFDAD0] bg-white p-5 shadow-2xs space-y-3"
                  >
                    <h3 className="text-base font-bold text-[#112218]">
                      {hi ? "+ प्लॉट जोड़ें" : "+ Add Plot"}
                    </h3>
                    {plotError && (
                      <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-sm text-[#991B1B]">
                        {plotError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px_auto]">
                      <input
                        type="text"
                        value={plotName}
                        onChange={(e) => setPlotName(e.target.value)}
                        placeholder={hi ? "प्लॉट का नाम (जैसे: उत्तरी प्लॉट)" : "Plot name (e.g. North Plot)"}
                        className="min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                        required
                      />
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={plotArea}
                        onChange={(e) => setPlotArea(e.target.value)}
                        placeholder={hi ? "एकड़" : "Acres"}
                        className="min-h-[44px] rounded-xl border border-[#D4CEC0] bg-[#FAF8F3] px-3.5 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={plotBusy}
                        className="min-h-[44px] cursor-pointer rounded-xl bg-[#1B4332] px-5 text-sm font-bold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                      >
                        {plotBusy ? (hi ? "जोड़ रहा है…" : "Adding…") : hi ? "जोड़ें" : "Add Plot"}
                      </button>
                    </div>
                  </form>
                )}

                {cropsError && (
                  <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7] px-4 py-2.5 text-sm text-[#78350F]">
                    {cropsError}
                  </div>
                )}

                {/* Plots & Crop Cycles */}
                {detail.plots.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#CFC8B8] bg-white/80 p-8 text-center text-sm text-[#4F5D54]">
                    {hi
                      ? "अभी कोई प्लॉट नहीं है। ऊपर से अपना पहला प्लॉट जोड़ें।"
                      : "No plots yet. Add your first plot above to start recording crops."}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {detail.plots.map((plot) => {
                      const plotCycles = detail.cycles.filter((c) => c.plotId === plot._id);
                      const isPlanting = plantingPlotId === plot._id;

                      return (
                        <div
                          key={plot._id}
                          className="rounded-2xl border border-[#DFDAD0] bg-white p-5 shadow-2xs space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
                            <div>
                              <h3 className="text-lg font-bold text-[#112218]">{plot.name}</h3>
                              {plot.areaAcres !== undefined && (
                                <p className="text-xs text-[#4F5D54]">
                                  {formatArea(plot.areaAcres, hi)}
                                </p>
                              )}
                            </div>

                            {!detail.farm.isArchived && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPlantingPlotId(isPlanting ? null : plot._id);
                                  setCycleError(null);
                                  if (!isPlanting && crops.length > 0 && !cycleCropId) {
                                    setCycleCropId(crops[0].cropId);
                                  }
                                }}
                                className="min-h-[40px] cursor-pointer rounded-full bg-[#EAF4EE] px-4 text-xs font-bold text-[#1B4332] hover:bg-[#D4EBD9]"
                              >
                                {isPlanting
                                  ? hi
                                    ? "बंद करें"
                                    : "Cancel"
                                  : hi
                                    ? "+ फसल लगाएं"
                                    : "+ Plant Crop"}
                              </button>
                            )}
                          </div>

                          {/* Plant Crop Form */}
                          {isPlanting && (
                            <form
                              onSubmit={(e) => void handlePlantCrop(e, plot._id)}
                              className="rounded-xl border border-[#CFE0D5] bg-[#F5F9F6] p-4 space-y-3"
                            >
                              {cycleError && (
                                <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                                  {cycleError}
                                </div>
                              )}

                              <div>
                                <label className="mb-1 block text-xs font-semibold text-[#1B4332]">
                                  {hi ? "फसल चुनें *" : "Select crop *"}
                                </label>
                                {cropsLoading ? (
                                  <p className="text-xs text-[#4F5D54]">
                                    {hi ? "फसल सूची लोड हो रही है…" : "Loading crops…"}
                                  </p>
                                ) : (
                                  <select
                                    value={cycleCropId}
                                    onChange={(e) => setCycleCropId(e.target.value)}
                                    className="w-full min-h-[44px] rounded-xl border border-[#C6D8CC] bg-white px-3 text-sm"
                                    required
                                  >
                                    <option value="">
                                      {hi ? "फसल चुनें…" : "Choose a crop…"}
                                    </option>
                                    {crops.map((c) => (
                                      <option key={c.cropId} value={c.cropId}>
                                        {c.name[lang]} ({c.name[hi ? "en" : "hi"]}) —{" "}
                                        {c.aiSupported
                                          ? hi
                                            ? "AI पत्ती जांच उपलब्ध"
                                            : "AI leaf screening supported"
                                          : hi
                                            ? "केवल रिकॉर्ड"
                                            : "Record only"}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                {selectedCropInfo && (
                                  <p
                                    className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                      selectedCropInfo.aiSupported
                                        ? "bg-[#EAF4EE] text-[#1B4332]"
                                        : "bg-[#FEF3C7] text-[#78350F]"
                                    }`}
                                  >
                                    {selectedCropInfo.aiSupported
                                      ? hi
                                        ? "✓ AI पत्ती जांच समर्थित"
                                        : "✓ AI leaf screening supported"
                                      : hi
                                        ? "केवल खेत रिकॉर्ड (AI पत्ती जांच उपलब्ध नहीं)"
                                        : "Farm record only (AI leaf screening unavailable)"}
                                  </p>
                                )}
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-[#1B4332]">
                                    {hi ? "बुवाई की तारीख *" : "Sowing date *"}
                                  </label>
                                  <input
                                    type="date"
                                    value={sowingDate}
                                    onChange={(e) => setSowingDate(e.target.value)}
                                    className="w-full min-h-[44px] rounded-xl border border-[#C6D8CC] bg-white px-3 text-sm"
                                    required
                                  />
                                </div>
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-[#1B4332]">
                                    {hi ? "अनुमानित कटाई (वैकल्पिक)" : "Expected harvest (optional)"}
                                  </label>
                                  <input
                                    type="date"
                                    value={expectedHarvestDate}
                                    min={sowingDate || undefined}
                                    onChange={(e) => setExpectedHarvestDate(e.target.value)}
                                    className="w-full min-h-[44px] rounded-xl border border-[#C6D8CC] bg-white px-3 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-[#1B4332]">
                                    {hi ? "मौसम" : "Season"}
                                  </label>
                                  <select
                                    value={cycleSeason}
                                    onChange={(e) => setCycleSeason(e.target.value as CropSeason | "")}
                                    className="w-full min-h-[44px] rounded-xl border border-[#C6D8CC] bg-white px-3 text-sm"
                                  >
                                    <option value="">{hi ? "वैकल्पिक" : "Optional"}</option>
                                    {SEASONS.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s[lang]}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-[#1B4332]">
                                    {hi ? "किस्म (वैकल्पिक)" : "Variety (optional)"}
                                  </label>
                                  <input
                                    type="text"
                                    value={cycleVariety}
                                    onChange={(e) => setCycleVariety(e.target.value)}
                                    placeholder={hi ? "जैसे: पूसा रूबी" : "e.g. Pusa Ruby"}
                                    className="w-full min-h-[44px] rounded-xl border border-[#C6D8CC] bg-white px-3 text-sm"
                                  />
                                </div>
                              </div>

                              <button
                                type="submit"
                                disabled={cycleBusy || cropsLoading}
                                className="min-h-[44px] cursor-pointer rounded-xl bg-[#1B4332] px-5 text-sm font-bold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                              >
                                {cycleBusy
                                  ? hi
                                    ? "सहेज रहा है…"
                                    : "Saving…"
                                  : hi
                                    ? "फसल चक्र सहेजें"
                                    : "Save Crop Cycle"}
                              </button>
                            </form>
                          )}

                          {/* Cycle List */}
                          {plotCycles.length === 0 ? (
                            <p className="text-sm text-[#4F5D54]">
                              {hi
                                ? "इस प्लॉट पर अभी कोई फसल दर्ज नहीं है।"
                                : "No crops planted on this plot yet."}
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              {plotCycles.map((cycle) => {
                                const catalogCrop = cropById.get(cycle.cropId);
                                return (
                                  <div
                                    key={cycle._id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E1D6] bg-[#FAF8F3] p-3.5"
                                  >
                                    <div className="space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold text-[#112218]">
                                          {cycle.cropName[lang]}
                                        </span>
                                        {statusBadge(cycle.status, lang)}
                                        {catalogCrop && (
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                              catalogCrop.aiSupported
                                                ? "bg-[#EAF4EE] text-[#1B4332]"
                                                : "bg-[#FEF3C7] text-[#78350F]"
                                            }`}
                                          >
                                            {catalogCrop.aiSupported
                                              ? hi
                                                ? "AI जांच"
                                                : "AI screening"
                                              : hi
                                                ? "केवल रिकॉर्ड"
                                                : "Record only"}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-[#4F5D54]">
                                        {hi ? "बुवाई:" : "Sown:"} {formatDate(cycle.sowingDate)}
                                        {cycle.expectedHarvestDate
                                          ? ` · ${hi ? "अनुमानित कटाई:" : "Expected:"} ${formatDate(cycle.expectedHarvestDate)}`
                                          : ""}
                                        {cycle.actualHarvestDate
                                          ? ` · ${hi ? "कटाई:" : "Harvested:"} ${formatDate(cycle.actualHarvestDate)}`
                                          : ""}
                                        {cycle.season ? ` · ${cycle.season}` : ""}
                                        {cycle.variety ? ` · ${cycle.variety}` : ""}
                                      </p>
                                    </div>

                                    {cycle.status === "active" && !detail.farm.isArchived && (
                                      <button
                                        type="button"
                                        disabled={completingCycleId === cycle._id}
                                        onClick={() => void handleCompleteCycle(cycle._id)}
                                        className="min-h-[36px] cursor-pointer rounded-lg border border-[#2D6A4F]/30 bg-white px-3 text-xs font-semibold text-[#1B4332] hover:bg-[#EAF4EE] disabled:opacity-50"
                                      >
                                        {completingCycleId === cycle._id
                                          ? hi
                                            ? "पूर्ण हो रहा…"
                                            : "Completing…"
                                          : hi
                                            ? "सीज़न पूर्ण करें"
                                            : "Complete Cycle"}
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
