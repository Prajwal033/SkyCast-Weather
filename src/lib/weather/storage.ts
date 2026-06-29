// Local storage helpers for SkyCast
const KEYS = {
  apiKey: "skycast:apiKey",
  unit: "skycast:unit",
  theme: "skycast:theme",
  favorites: "skycast:favorites",
  history: "skycast:history",
  lastCity: "skycast:lastCity",
};

const isBrowser = () => typeof window !== "undefined";

// Default API key baked into the build (public client-side key)
const DEFAULT_API_KEY = (import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined) ?? "";

export const storage = {
  getApiKey: (): string =>
    (isBrowser() ? localStorage.getItem(KEYS.apiKey) ?? "" : "") || DEFAULT_API_KEY,
  setApiKey: (v: string) => isBrowser() && localStorage.setItem(KEYS.apiKey, v),

  getUnit: (): "metric" | "imperial" =>
    (isBrowser() ? (localStorage.getItem(KEYS.unit) as "metric" | "imperial") : null) || "metric",
  setUnit: (v: "metric" | "imperial") => isBrowser() && localStorage.setItem(KEYS.unit, v),

  getTheme: (): "light" | "dark" =>
    (isBrowser() ? (localStorage.getItem(KEYS.theme) as "light" | "dark") : null) || "dark",
  setTheme: (v: "light" | "dark") => isBrowser() && localStorage.setItem(KEYS.theme, v),

  getFavorites: (): string[] => {
    if (!isBrowser()) return [];
    try {
      return JSON.parse(localStorage.getItem(KEYS.favorites) || "[]");
    } catch {
      return [];
    }
  },
  setFavorites: (v: string[]) =>
    isBrowser() && localStorage.setItem(KEYS.favorites, JSON.stringify(v)),

  getHistory: (): string[] => {
    if (!isBrowser()) return [];
    try {
      return JSON.parse(localStorage.getItem(KEYS.history) || "[]");
    } catch {
      return [];
    }
  },
  pushHistory: (city: string) => {
    if (!isBrowser()) return;
    const cur = storage.getHistory().filter((c) => c.toLowerCase() !== city.toLowerCase());
    const next = [city, ...cur].slice(0, 8);
    localStorage.setItem(KEYS.history, JSON.stringify(next));
  },
  clearHistory: () => isBrowser() && localStorage.removeItem(KEYS.history),

  getLastCity: (): string => (isBrowser() ? localStorage.getItem(KEYS.lastCity) ?? "" : ""),
  setLastCity: (v: string) => isBrowser() && localStorage.setItem(KEYS.lastCity, v),
};
