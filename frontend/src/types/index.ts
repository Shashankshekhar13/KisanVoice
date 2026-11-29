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
