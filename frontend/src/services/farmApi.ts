import type {
  ApiEnvelope,
  AuthPayload,
  CropCatalogItem,
  CropCycleRecord,
  CropSeason,
  FarmHistoryData,
  FarmRecord,
  FarmerUser,
  IrrigationType,
  Lang,
  PlotRecord,
  SoilType,
} from "../types";

const BASE = import.meta.env.VITE_FARM_API_URL ?? "/api/v1";
const TOKEN_KEY = "kisanvoice_auth_token";

export class FarmApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    /* ignore storage errors */
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireToken = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = getAuthToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  } else if (requireToken) {
    throw new FarmApiError("Please log in to continue.", 401, "AUTH_REQUIRED");
  }

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch {
    throw new FarmApiError(
      "Cannot reach the KisanVoice farm server (port 5000). Please make sure it is running.",
      0,
      "NETWORK_ERROR",
    );
  }

  let body: ApiEnvelope<T> | null;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    body = null;
  }

  if (!response.ok || !body?.success) {
    const details = body?.error?.details;
    const message =
      details && details.length > 0
        ? details.map((d) => d.message).join(" ")
        : body?.message || "Something went wrong. Please try again.";
    throw new FarmApiError(
      message,
      response.status,
      body?.error?.code ?? "API_ERROR",
    );
  }

  return body.data as T;
}

/* ── Authentication ── */

export async function registerFarmer(input: {
  fullName: string;
  email: string;
  password: string;
  preferredLanguage: Lang;
  village?: string;
  district?: string;
  state?: string;
}): Promise<AuthPayload> {
  const data = await request<AuthPayload>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  setAuthToken(data.token);
  return data;
}

export async function loginFarmer(input: {
  email: string;
  password: string;
}): Promise<AuthPayload> {
  const data = await request<AuthPayload>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  setAuthToken(data.token);
  return data;
}

export async function fetchCurrentFarmer(): Promise<FarmerUser> {
  const data = await request<{ user: FarmerUser }>("/auth/me", {}, true);
  return data.user;
}

export async function logoutFarmer(): Promise<void> {
  try {
    if (getAuthToken()) {
      await request<{ loggedOut: boolean }>(
        "/auth/logout",
        { method: "POST" },
        true,
      );
    }
  } finally {
    setAuthToken(null);
  }
}

/* ── Crops ── */

export async function fetchCropCatalog(): Promise<CropCatalogItem[]> {
  const data = await request<{ crops: CropCatalogItem[] }>("/crops");
  return data.crops;
}

/* ── Farms, Plots & Crop Cycles ── */

export async function fetchFarms(includeArchived = false): Promise<FarmRecord[]> {
  const qs = includeArchived ? "?includeArchived=true" : "";
  const data = await request<{ farms: FarmRecord[] }>(`/farms${qs}`, {}, true);
  return data.farms;
}

export async function createFarm(input: {
  name: string;
  location: { place: string; district?: string; state?: string };
  totalAreaAcres?: number;
  soilType?: SoilType;
  irrigationType?: IrrigationType;
  notes?: string;
}): Promise<FarmRecord> {
  const data = await request<{ farm: FarmRecord }>(
    "/farms",
    { method: "POST", body: JSON.stringify(input) },
    true,
  );
  return data.farm;
}

export async function archiveFarm(farmId: string): Promise<FarmRecord> {
  const data = await request<{ farm: FarmRecord }>(
    `/farms/${encodeURIComponent(farmId)}/archive`,
    { method: "POST" },
    true,
  );
  return data.farm;
}

export async function fetchFarmHistory(farmId: string): Promise<FarmHistoryData> {
  return request<FarmHistoryData>(
    `/farms/${encodeURIComponent(farmId)}/history`,
    {},
    true,
  );
}

export async function createPlot(
  farmId: string,
  input: { name: string; areaAcres?: number; notes?: string },
): Promise<PlotRecord> {
  const data = await request<{ plot: PlotRecord }>(
    `/farms/${encodeURIComponent(farmId)}/plots`,
    { method: "POST", body: JSON.stringify(input) },
    true,
  );
  return data.plot;
}

export async function createCropCycle(
  plotId: string,
  input: {
    cropId: string;
    variety?: string;
    season?: CropSeason;
    sowingDate: string;
    expectedHarvestDate?: string;
    notes?: string;
  },
): Promise<CropCycleRecord> {
  const data = await request<{ cycle: CropCycleRecord }>(
    `/plots/${encodeURIComponent(plotId)}/cycles`,
    { method: "POST", body: JSON.stringify(input) },
    true,
  );
  return data.cycle;
}

export async function completeCropCycle(
  cycleId: string,
  input: { actualHarvestDate?: string; notes?: string } = {},
): Promise<CropCycleRecord> {
  const data = await request<{ cycle: CropCycleRecord }>(
    `/cycles/${encodeURIComponent(cycleId)}/complete`,
    { method: "POST", body: JSON.stringify(input) },
    true,
  );
  return data.cycle;
}
