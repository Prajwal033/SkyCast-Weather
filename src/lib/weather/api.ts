// OpenWeatherMap API wrapper
// API key is read from VITE_OPENWEATHER_API_KEY in .env — never hardcoded.
export type Unit = "metric" | "imperial";

const BASE = "https://api.openweathermap.org/data/2.5";
const GEO = "https://api.openweathermap.org/geo/1.0";

function getApiKey(): string {
  return (import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined) ?? "";
}

async function getJSON<T>(url: string): Promise<T> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("API key not configured. Set VITE_OPENWEATHER_API_KEY in your .env file.");
  }

  // Append key at fetch time — never stored or logged
  const target = new URL(url);
  target.searchParams.set("appid", apiKey);

  let res: Response;
  try {
    res = await fetch(target.toString());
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
  currentByCity: (city: string, units: Unit) =>
    getJSON<any>(`${BASE}/weather?q=${encodeURIComponent(city)}&units=${units}`),

  currentByCoords: (lat: number, lon: number, units: Unit) =>
    getJSON<any>(`${BASE}/weather?lat=${lat}&lon=${lon}&units=${units}`),

  forecastByCoords: (lat: number, lon: number, units: Unit) =>
    getJSON<any>(`${BASE}/forecast?lat=${lat}&lon=${lon}&units=${units}`),

  geocode: (q: string) =>
    getJSON<any[]>(`${GEO}/direct?q=${encodeURIComponent(q)}&limit=5`),
};
