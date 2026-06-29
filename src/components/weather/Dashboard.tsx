// SkyCast main dashboard component
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search, MapPin, Star, StarOff, Loader2, Sun, Moon, Wind, Droplets,
  Gauge, Eye, EyeOff, Sunrise, Sunset, ThermometerSun, RefreshCw, X, Key,
  CheckCircle2, AlertCircle,
} from "lucide-react";

import { api, validateApiKeyFormat, type Unit } from "@/lib/weather/api";
import { storage } from "@/lib/weather/storage";
import {
  aggregateDaily, classify, fmtDay, fmtHour, fmtTime, speedUnit, tempUnit,
} from "@/lib/weather/weather";
import { WeatherBackground } from "./WeatherBackground";

type Current = any;
type Forecast = any;

const REFRESH_MS = 10 * 60 * 1000;

export function Dashboard() {
  const [apiKey, setApiKeyState] = useState("");
  const [unit, setUnit] = useState<Unit>("metric");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [query, setQuery] = useState("");
  const [current, setCurrent] = useState<Current | null>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [showKey, setShowKey] = useState(false);
  const refreshTimer = useRef<number | null>(null);

  // Hydrate from local storage
  useEffect(() => {
    setApiKeyState(storage.getApiKey());
    setUnit(storage.getUnit());
    setTheme(storage.getTheme());
    setFavorites(storage.getFavorites());
    setHistory(storage.getHistory());
  }, []);

  // Apply theme to <html>
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    storage.setTheme(theme);
  }, [theme]);

  const loadByCity = useCallback(
    async (city: string) => {
      if (!apiKey) {
        setError("Add your free OpenWeatherMap API key to get started.");
        setShowKey(true);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const cur = await api.currentByCity(city, apiKey, unit);
        const fc = await api.forecastByCoords(cur.coord.lat, cur.coord.lon, apiKey, unit);
        setCurrent(cur);
        setForecast(fc);
        storage.setLastCity(cur.name);
        storage.pushHistory(cur.name);
        setHistory(storage.getHistory());
      } catch (e: any) {
        setError(e?.message ?? "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [apiKey, unit],
  );

  const loadByCoords = useCallback(
    async (lat: number, lon: number) => {
      if (!apiKey) {
        setError("Add your free OpenWeatherMap API key to get started.");
        setShowKey(true);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const cur = await api.currentByCoords(lat, lon, apiKey, unit);
        const fc = await api.forecastByCoords(lat, lon, apiKey, unit);
        setCurrent(cur);
        setForecast(fc);
        storage.setLastCity(cur.name);
      } catch (e: any) {
        setError(e?.message ?? "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [apiKey, unit],
  );

  // Initial fetch
  useEffect(() => {
    if (!apiKey) return;
    const last = storage.getLastCity();
    if (last) {
      void loadByCity(last);
    } else if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => loadByCoords(pos.coords.latitude, pos.coords.longitude),
        () => loadByCity("London"),
        { timeout: 6000 },
      );
    } else {
      void loadByCity("London");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, unit]);

  // Auto-refresh every 10 minutes
  useEffect(() => {
    if (!current) return;
    if (refreshTimer.current) window.clearInterval(refreshTimer.current);
    refreshTimer.current = window.setInterval(() => {
      if (current?.name) void loadByCity(current.name);
    }, REFRESH_MS) as unknown as number;
    return () => {
      if (refreshTimer.current) window.clearInterval(refreshTimer.current);
    };
  }, [current, loadByCity]);

  const condition = useMemo(
    () => (current ? classify(current.weather[0].main, current.weather[0].icon) : "sunny"),
    [current],
  );

  const tz = current?.timezone ?? 0;

  const hourly = useMemo(() => {
    if (!forecast?.list) return [];
    return forecast.list.slice(0, 8); // 8 * 3h = 24h
  }, [forecast]);

  const daily = useMemo(
    () => (forecast?.list ? aggregateDaily(forecast.list, tz) : []),
    [forecast, tz],
  );

  const isFavorite = current && favorites.includes(current.name);

  function toggleFavorite() {
    if (!current) return;
    const next = favorites.includes(current.name)
      ? favorites.filter((c) => c !== current.name)
      : [...favorites, current.name];
    setFavorites(next);
    storage.setFavorites(next);
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    void loadByCity(q);
    setQuery("");
  }

  function saveKey(k: string) {
    storage.setApiKey(k.trim());
    setApiKeyState(k.trim());
    setShowKey(false);
    setError("");
  }


  return (
    <div className="sky-shell">
      <WeatherBackground condition={condition} />

      <div className="sky-container">
        <header className="sky-header glass">
          <div className="flex items-center gap-3">
            <div className="sky-logo">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">SkyCast</h1>
              <p className="text-xs opacity-70">Real-time weather, beautifully.</p>
            </div>
          </div>

          <form onSubmit={onSearch} className="sky-search" role="search">
            <Search className="h-4 w-4 opacity-70" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any city…"
              aria-label="Search city"
              list="sky-history"
            />
            <datalist id="sky-history">
              {history.map((h) => (
                <option key={h} value={h} />
              ))}
            </datalist>
            <button type="submit" className="sky-btn sky-btn--primary">Search</button>
          </form>

          <div className="sky-tools">
            <button
              className="sky-icon-btn"
              title="Use my location"
              onClick={() =>
                navigator.geolocation?.getCurrentPosition(
                  (p) => loadByCoords(p.coords.latitude, p.coords.longitude),
                  () => setError("Couldn't access your location."),
                )
              }
              aria-label="Use my location"
            >
              <MapPin className="h-4 w-4" />
            </button>
            <div className="sky-unit" role="group" aria-label="Temperature units">
              <button
                className={unit === "metric" ? "active" : ""}
                onClick={() => {
                  setUnit("metric");
                  storage.setUnit("metric");
                }}
              >°C</button>
              <button
                className={unit === "imperial" ? "active" : ""}
                onClick={() => {
                  setUnit("imperial");
                  storage.setUnit("imperial");
                }}
              >°F</button>
            </div>
            <button
              className="sky-icon-btn"
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              className="sky-icon-btn"
              title="API key"
              aria-label="API key settings"
              onClick={() => setShowKey(true)}
            >
              <Key className="h-4 w-4" />
            </button>
          </div>
        </header>

        {favorites.length > 0 && (
          <div className="sky-fav-bar">
            {favorites.map((f) => (
              <button key={f} className="sky-chip" onClick={() => loadByCity(f)}>
                <Star className="h-3 w-3" /> {f}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="sky-error glass" role="alert">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loading && !current && (
          <div className="sky-loading glass">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>Fetching the sky…</span>
          </div>
        )}

        {!apiKey && !current && !loading && (
          <div className="sky-loading glass" style={{ flexDirection: "column", textAlign: "center", gap: "0.75rem" }}>
            <Key className="h-8 w-8 opacity-80" />
            <div>
              <h2 className="text-lg font-semibold">Welcome to SkyCast</h2>
              <p className="text-sm opacity-80 max-w-md">
                To get started, add a free OpenWeatherMap API key. It's stored only in your browser.
              </p>
            </div>
            <button className="sky-btn sky-btn--primary" onClick={() => setShowKey(true)}>
              Add API key
            </button>
            <a
              href="https://home.openweathermap.org/users/sign_up"
              target="_blank" rel="noreferrer"
              className="text-xs underline opacity-80"
            >
              Don't have one? Get a free key →
            </a>
          </div>
        )}


        {current && (
          <main className="sky-main">
            <section className="sky-current glass">
              <div className="sky-current__head">
                <div>
                  <h2 className="text-2xl font-semibold">
                    {current.name}
                    {current.sys?.country ? `, ${current.sys.country}` : ""}
                  </h2>
                  <p className="opacity-70 text-sm capitalize">
                    {current.weather[0].description}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className="sky-icon-btn"
                    onClick={() => loadByCity(current.name)}
                    title="Refresh"
                    aria-label="Refresh"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  </button>
                  <button
                    className="sky-icon-btn"
                    onClick={toggleFavorite}
                    title={isFavorite ? "Remove favorite" : "Add favorite"}
                    aria-label="Toggle favorite"
                  >
                    {isFavorite ? <Star className="h-4 w-4 fill-current" /> : <StarOff className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="sky-current__body">
                <img
                  className="sky-current__icon"
                  src={`https://openweathermap.org/img/wn/${current.weather[0].icon}@4x.png`}
                  alt={current.weather[0].description}
                  width={160}
                  height={160}
                />
                <div className="sky-current__temp">
                  <span className="text-7xl md:text-8xl font-light tracking-tight">
                    {Math.round(current.main.temp)}
                  </span>
                  <span className="text-2xl opacity-80">{tempUnit(unit)}</span>
                </div>
              </div>

              <div className="sky-metrics">
                <Metric icon={<ThermometerSun className="h-4 w-4" />} label="Feels like" value={`${Math.round(current.main.feels_like)}${tempUnit(unit)}`} />
                <Metric icon={<Droplets className="h-4 w-4" />} label="Humidity" value={`${current.main.humidity}%`} />
                <Metric icon={<Wind className="h-4 w-4" />} label="Wind" value={`${Math.round(current.wind.speed)} ${speedUnit(unit)}`} />
                <Metric icon={<Gauge className="h-4 w-4" />} label="Pressure" value={`${current.main.pressure} hPa`} />
                <Metric icon={<Eye className="h-4 w-4" />} label="Visibility" value={`${(current.visibility / 1000).toFixed(1)} km`} />
                <Metric icon={<Sunrise className="h-4 w-4" />} label="Sunrise" value={fmtTime(current.sys.sunrise, tz)} />
                <Metric icon={<Sunset className="h-4 w-4" />} label="Sunset" value={fmtTime(current.sys.sunset, tz)} />
              </div>
            </section>

            <section className="sky-hourly glass">
              <h3 className="sky-section-title">Next 24 Hours</h3>
              <div className="sky-hourly__scroll">
                {hourly.map((h: any) => (
                  <div key={h.dt} className="sky-hour-card">
                    <span className="text-xs opacity-70">{fmtHour(h.dt, tz)}</span>
                    <img
                      src={`https://openweathermap.org/img/wn/${h.weather[0].icon}@2x.png`}
                      alt={h.weather[0].description}
                      width={56}
                      height={56}
                    />
                    <span className="text-lg font-medium">
                      {Math.round(h.main.temp)}°
                    </span>
                    <span className="text-[10px] opacity-60">{Math.round(h.pop * 100)}%</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="sky-daily">
              <h3 className="sky-section-title">5-Day Forecast</h3>
              <div className="sky-daily__grid">
                {daily.map((d) => (
                  <div key={d.dt} className="sky-day-card glass">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{fmtDay(d.dt, tz)}</span>
                      <span className="text-xs opacity-70 capitalize">{d.desc}</span>
                    </div>
                    <img
                      src={`https://openweathermap.org/img/wn/${d.icon}@2x.png`}
                      alt={d.desc}
                      width={64}
                      height={64}
                    />
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-semibold">{Math.round(d.max)}°</span>
                      <span className="opacity-60">{Math.round(d.min)}°</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </main>
        )}

        <footer className="sky-footer">
          <span>Powered by OpenWeatherMap · Auto-refreshes every 10 min</span>
        </footer>
      </div>

      {showKey && (
        <ApiKeyModal
          initial={apiKey}
          onClose={() => setShowKey(false)}
          onSave={saveKey}
        />
      )}
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="sky-metric">
      <div className="sky-metric__icon">{icon}</div>
      <div>
        <div className="text-xs opacity-70">{label}</div>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  );
}

function ApiKeyModal({
  initial, onClose, onSave,
}: { initial: string; onClose: () => void; onSave: (k: string) => void }) {
  const [val, setVal] = useState(initial);
  const [show, setShow] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const trimmed = val.trim();
  const format = validateApiKeyFormat(trimmed);
  // Only show format hint once user has typed something
  const showFormatHint = trimmed.length > 0 && !format.ok;

  async function handleSave() {
    setVerifyMsg(null);
    if (!format.ok) {
      setVerifyMsg({ ok: false, text: format.message ?? "Invalid key." });
      return;
    }
    setVerifying(true);
    const result = await api.verifyKey(trimmed);
    setVerifying(false);
    if (!result.ok) {
      setVerifyMsg({ ok: false, text: result.message ?? "Key verification failed." });
      return;
    }
    onSave(trimmed);
  }

  return (
    <div className="sky-modal-backdrop" onClick={onClose}>
      <div className="sky-modal glass" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">OpenWeatherMap API Key</h3>
          <button className="sky-icon-btn" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm opacity-80 mb-3">
          Get a free key at{" "}
          <a
            href="https://home.openweathermap.org/api_keys"
            target="_blank" rel="noreferrer"
            className="underline"
          >
            openweathermap.org
          </a>
          . It's stored only in your browser. New keys can take up to 2 hours to activate.
        </p>

        <label htmlFor="sky-apikey" className="sr-only">API key</label>
        <div style={{ position: "relative" }}>
          <input
            id="sky-apikey"
            autoFocus
            type={show ? "text" : "password"}
            value={val}
            onChange={(e) => { setVal(e.target.value); setVerifyMsg(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !verifying) void handleSave(); }}
            placeholder="32-character API key"
            className="sky-input"
            spellCheck={false}
            autoComplete="off"
            maxLength={64}
            aria-invalid={showFormatHint}
            aria-describedby="sky-apikey-hint"
            style={{ paddingRight: "2.5rem" }}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide key" : "Show key"}
            className="sky-icon-btn"
            style={{ position: "absolute", right: "0.25rem", top: "50%", transform: "translateY(-50%)" }}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div id="sky-apikey-hint" className="text-xs mt-2 min-h-[1.25rem]" aria-live="polite">
          {verifyMsg ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", color: verifyMsg.ok ? "#34d399" : "#fca5a5" }}>
              {verifyMsg.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
              {verifyMsg.text}
            </span>
          ) : showFormatHint ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", color: "#fca5a5" }}>
              <AlertCircle className="h-3.5 w-3.5" />
              {format.message}
            </span>
          ) : format.ok ? (
            <span className="opacity-70">Looks good — click Save to verify.</span>
          ) : (
            <span className="opacity-60">Tip: 32 hex characters (letters a–f, digits 0–9).</span>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-3">
          <button className="sky-btn" onClick={onClose} disabled={verifying}>Cancel</button>
          <button
            className="sky-btn sky-btn--primary"
            onClick={handleSave}
            disabled={verifying || !format.ok}
          >
            {verifying ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying…
              </span>
            ) : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

