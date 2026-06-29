// OpenWeatherMap API wrapper
export type Unit = "metric" | "imperial";

const BASE = "https://api.openweathermap.org/data/2.5";
const GEO = "https://api.openweathermap.org/geo/1.0";

// OpenWeatherMap keys are 32 hex characters
const API_KEY_REGEX = /^[a-f0-9]{32}$/i;

export function validateApiKeyFormat(key: string): { ok: boolean; message?: string } {
  const trimmed = key.trim();
  if (!trimmed) return { ok: false, message: "API key cannot be empty." };
  if (/\s/.test(trimmed)) return { ok: false, message: "API key should not contain spaces." };
  if (trimmed.length !== 32)
    return {
      ok: false,
      message: `API key should be 32 characters (you entered ${trimmed.length}).`,
    };
  if (!API_KEY_REGEX.test(trimmed))
    return { ok: false, message: "API key should only contain letters a–f and digits 0–9." };
  return { ok: true };
}

async function getJSON<T>(url: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error("Network error. Check your internet connection and try again.");
  }
  if (!res.ok) {
    if (res.status === 401)
      throw new Error(
        "Invalid API key. New OpenWeatherMap keys can take up to 2 hours to activate.",
      );
    if (res.status === 404) throw new Error("City not found. Try a different name or spelling.");
    if (res.status === 429)
      throw new Error("Rate limit reached. Please wait a moment and try again.");
    if (res.status >= 500)
      throw new Error("OpenWeatherMap service is temporarily unavailable.");
    throw new Error(`Request failed (${res.status}).`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  currentByCity: (city: string, apiKey: string, units: Unit) =>
    getJSON<any>(`${BASE}/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${apiKey}`),

  currentByCoords: (lat: number, lon: number, apiKey: string, units: Unit) =>
    getJSON<any>(`${BASE}/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${apiKey}`),

  forecastByCoords: (lat: number, lon: number, apiKey: string, units: Unit) =>
    getJSON<any>(`${BASE}/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${apiKey}`),

  geocode: (q: string, apiKey: string) =>
    getJSON<any[]>(`${GEO}/direct?q=${encodeURIComponent(q)}&limit=5&appid=${apiKey}`),

  // Lightweight ping to verify a key works
  verifyKey: async (apiKey: string): Promise<{ ok: boolean; message?: string }> => {
    try {
      await getJSON<any>(`${BASE}/weather?q=London&appid=${apiKey}`);
      return { ok: true };
    } catch (e: any) {
      return { ok: false, message: e?.message ?? "Could not verify key." };
    }
  },
};

