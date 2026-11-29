import type {
  ChatResponse,
  CropAnalysis,
  GeoPlace,
  Lang,
  Profile,
  ScanRecord,
  WeatherData,
} from "../types";

const BASE = import.meta.env.VITE_API_URL ?? "/api/v1";

async function safeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error("Cannot reach KisanVoice server");
  }
}

async function handle<T>(r: Response): Promise<T> {
  if (!r.ok) {
    let detail = "Something went wrong. Please try again.";
    try {
      const body = await r.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      /* keep default message */
    }
    throw new Error(detail);
  }
  return r.json();
}

export function sendChat(message: string, sessionId: string | null, language: Lang) {
  return safeFetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, session_id: sessionId, language }),
  }).then((r) => handle<ChatResponse>(r));
}

export function analyzeCrop(
  file: File,
  sessionId: string | null,
  language: Lang,
  profileId?: string | null,
  crop?: string | null,
) {
  const form = new FormData();
  form.append("file", file);
  form.append("language", language);
  if (sessionId) form.append("session_id", sessionId);
  if (profileId) form.append("profile_id", profileId);
  if (crop) form.append("crop", crop);
  return safeFetch(`${BASE}/crop/analyze`, { method: "POST", body: form }).then((r) =>
    handle<CropAnalysis>(r),
  );
}

export function geocodePlace(q: string) {
  return safeFetch(`${BASE}/weather/geocode?q=${encodeURIComponent(q)}`).then((r) =>
    handle<GeoPlace[]>(r),
  );
}

export function fetchWeather(lat: number, lon: number) {
  return safeFetch(`${BASE}/weather?lat=${lat}&lon=${lon}`).then((r) =>
    handle<WeatherData>(r),
  );
}

export function createProfile(body: {
  name?: string | null;
  place: string;
  latitude: number;
  longitude: number;
  language: Lang;
}) {
  return safeFetch(`${BASE}/profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => handle<Profile>(r));
}

export function getProfile(id: string) {
  return safeFetch(`${BASE}/profile/${encodeURIComponent(id)}`).then((r) =>
    handle<Profile>(r),
  );
}

export function deleteProfile(id: string) {
  return safeFetch(`${BASE}/profile/${encodeURIComponent(id)}`, {
    method: "DELETE",
  }).then((r) => handle<{ deleted: boolean }>(r));
}

export function fetchHistory(profileId: string) {
  return safeFetch(`${BASE}/profile/${encodeURIComponent(profileId)}/history`).then((r) =>
    handle<ScanRecord[]>(r),
  );
}

export function submitFeedback(scanId: string, helpful: boolean) {
  return safeFetch(`${BASE}/scans/${encodeURIComponent(scanId)}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ helpful }),
  }).then((r) => handle<{ ok: boolean }>(r));
}
