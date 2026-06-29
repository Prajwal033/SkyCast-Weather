import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/weather/Dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkyCast — Real-Time Weather Dashboard" },
      {
        name: "description",
        content:
          "SkyCast is a modern, real-time weather dashboard with hourly and 5-day forecasts, favorites, and beautiful animated backgrounds.",
      },
      { property: "og:title", content: "SkyCast — Real-Time Weather Dashboard" },
      {
        property: "og:description",
        content:
          "Search any city or use your location to see live weather, hourly trends, and a 5-day forecast.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <Dashboard />;
}
