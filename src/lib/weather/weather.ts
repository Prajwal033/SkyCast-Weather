// Weather domain helpers: condition classification, formatting, forecast aggregation
export type Condition = "sunny" | "cloudy" | "rainy" | "snowy" | "thunder" | "night" | "mist";

export function classify(main: string, iconCode?: string): Condition {
  const isNight = iconCode?.endsWith("n");
  const m = main?.toLowerCase() ?? "";
  if (m.includes("thunder")) return "thunder";
  if (m.includes("snow")) return "snowy";
  if (m.includes("rain") || m.includes("drizzle")) return "rainy";
  if (m.includes("mist") || m.includes("fog") || m.includes("haze") || m.includes("smoke"))
    return "mist";
  if (m.includes("cloud")) return "cloudy";
  if (isNight) return "night";
  return "sunny";
}

export const tempUnit = (u: "metric" | "imperial") => (u === "metric" ? "°C" : "°F");
export const speedUnit = (u: "metric" | "imperial") => (u === "metric" ? "m/s" : "mph");

export const fmtTime = (unix: number, tzOffset: number) => {
  const d = new Date((unix + tzOffset) * 1000);
  return d.toUTCString().slice(17, 22);
};

export const fmtHour = (unix: number, tzOffset: number) => {
  const d = new Date((unix + tzOffset) * 1000);
  const h = d.getUTCHours();
  const suffix = h >= 12 ? "PM" : "AM";
  const hh = ((h + 11) % 12) + 1;
  return `${hh} ${suffix}`;
};

export const fmtDay = (unix: number, tzOffset: number) => {
  const d = new Date((unix + tzOffset) * 1000);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()];
};

// Aggregate 3-hour forecast list into per-day summary (next ~5 days)
export function aggregateDaily(list: any[], tzOffset: number) {
  const days = new Map<string, any[]>();
  for (const item of list) {
    const d = new Date((item.dt + tzOffset) * 1000);
    const key = d.toISOString().slice(0, 10);
    if (!days.has(key)) days.set(key, []);
    days.get(key)!.push(item);
  }
  const out: {
    dt: number;
    min: number;
    max: number;
    icon: string;
    main: string;
    desc: string;
  }[] = [];
  for (const [, items] of days) {
    const temps = items.map((i) => i.main.temp);
    const mid = items[Math.floor(items.length / 2)];
    out.push({
      dt: items[0].dt,
      min: Math.min(...items.map((i) => i.main.temp_min)),
      max: Math.max(...items.map((i) => i.main.temp_max)),
      icon: mid.weather[0].icon,
      main: mid.weather[0].main,
      desc: mid.weather[0].description,
    });
    void temps;
  }
  return out.slice(0, 5);
}
