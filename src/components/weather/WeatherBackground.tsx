// Animated weather background that adapts to current condition.
import type { Condition } from "@/lib/weather/weather";

export function WeatherBackground({ condition }: { condition: Condition }) {
  return (
    <div className="weather-bg" data-condition={condition} aria-hidden="true">
      <div className="weather-bg__base" />
      {(condition === "sunny" || condition === "cloudy") && <div className="weather-bg__sun" />}
      {condition === "night" && (
        <>
          <div className="weather-bg__moon" />
          <div className="weather-bg__stars" />
        </>
      )}
      {(condition === "cloudy" || condition === "mist") && (
        <div className="weather-bg__clouds">
          <span /><span /><span /><span />
        </div>
      )}
      {condition === "rainy" && (
        <div className="weather-bg__rain">
          {Array.from({ length: 60 }).map((_, i) => (
            <span key={i} style={{ left: `${(i * 1.7) % 100}%`, animationDelay: `${(i % 10) * 0.15}s` }} />
          ))}
        </div>
      )}
      {condition === "snowy" && (
        <div className="weather-bg__snow">
          {Array.from({ length: 40 }).map((_, i) => (
            <span key={i} style={{ left: `${(i * 2.5) % 100}%`, animationDelay: `${(i % 10) * 0.4}s`, animationDuration: `${6 + (i % 5)}s` }} />
          ))}
        </div>
      )}
      {condition === "thunder" && (
        <>
          <div className="weather-bg__rain">
            {Array.from({ length: 60 }).map((_, i) => (
              <span key={i} style={{ left: `${(i * 1.7) % 100}%`, animationDelay: `${(i % 10) * 0.15}s` }} />
            ))}
          </div>
          <div className="weather-bg__lightning" />
        </>
      )}
    </div>
  );
}
