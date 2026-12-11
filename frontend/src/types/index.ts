export type Lang = "en" | "hi";

export interface SourceRef {
  title: string;
  url: string;
}

export interface ChatResponse {
  session_id: string;
  reply: string;
  language: string;
  source: string;
  fallback_reason: string | null;
  needs_photo: boolean;
  detected_crop: string | null;
  sources: SourceRef[];
}

export interface Prediction {
  label: string;
  crop: string;
  disease: string;
  confidence: number;
  is_healthy: boolean;
}

export interface CropAnalysis {
  session_id: string;
  scan_id?: string | null;
  crop?: string | null;
  status: "confident" | "uncertain" | "unsupported_crop";
  top_predictions: Prediction[];
  reply: string;
  source: string;
  fallback_reason: string | null;
  assumption: string | null;
  gradcam_png_base64: string | null;
  sources: SourceRef[];
}

export interface GeoPlace {
  name: string;
  admin1?: string | null;
  country?: string | null;
  latitude: number;
  longitude: number;
}

export interface WeatherDay {
  date: string;
  temp_max: number | null;
  temp_min: number | null;
  rain_chance: number | null;
  humidity_max: number | null;
}

export type WeatherRisk = "wet_humid" | "hot_dry" | "rain_soon";

export interface WeatherData {
  latitude: number;
  longitude: number;
  timezone?: string | null;
  current: {
    temperature_2m: number | null;
    relative_humidity_2m: number | null;
  };
  daily: WeatherDay[];
  risks: WeatherRisk[];
  attribution: string;
}

export interface Profile {
  id: string;
  name: string | null;
  place: string;
  latitude: number;
  longitude: number;
  language: Lang;
  created_at: string;
}

export interface ScanRecord {
  id: string;
  profile_id: string | null;
  session_id: string | null;
  status: string;
  disease: string | null;
  label: string | null;
  confidence: number | null;
  helpful: boolean | null;
  created_at: string;
}

/* ── KisanVoice v2.0 Express API Types ── */

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: {
    code: string;
    details?: { field: string; message: string }[];
  } | null;
}

export interface FarmerUser {
  id: string;
  fullName: string;
  email: string;
  preferredLanguage: Lang;
  village: string | null;
  district: string | null;
  state: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  user: FarmerUser;
  token: string;
  expiresAt: string;
}

export type CropSeason = "kharif" | "rabi" | "zaid" | "perennial";
export type CropCycleStatus = "planned" | "active" | "completed" | "failed";
export type SoilType =
  | "alluvial"
  | "black"
  | "red"
  | "laterite"
  | "sandy"
  | "loamy"
  | "other";
export type IrrigationType =
  | "rainfed"
  | "drip"
  | "sprinkler"
  | "canal"
  | "borewell"
  | "other";

export interface CropCatalogItem {
  _id: string;
  cropId: string;
  name: { en: string; hi: string };
  aliases: string[];
  category: string;
  seasons: CropSeason[];
  aiSupported: boolean;
  modelIdentifier: string | null;
}

export interface FarmRecord {
  _id: string;
  userId: string;
  name: string;
  location: {
    place: string;
    district?: string;
    state?: string;
    latitude?: number;
    longitude?: number;
  };
  totalAreaAcres?: number;
  soilType?: SoilType;
  irrigationType?: IrrigationType;
  notes?: string;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlotRecord {
  _id: string;
  userId: string;
  farmId: string;
  name: string;
  areaAcres?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CropCycleRecord {
  _id: string;
  userId: string;
  farmId: string;
  plotId: string;
  cropId: string;
  cropName: { en: string; hi: string };
  variety?: string;
  season?: CropSeason;
  sowingDate: string;
  expectedHarvestDate?: string;
  actualHarvestDate?: string;
  status: CropCycleStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FarmHistoryData {
  farm: FarmRecord;
  plots: PlotRecord[];
  cycles: CropCycleRecord[];
}
