import type { SearchConsoleSummary } from "@/types/seo";

/** Repeatable pseudo-random numbers (Park–Miller), so the demo shows the same figures on every visit. */
function seeded(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Sample Search Console figures for the widget until a property is connected. Clearly marked as a
 * demo wherever it shows; nothing here is real traffic.
 */
export function demoSearchConsole(days = 28): SearchConsoleSummary {
  const random = seeded(20261210);
  const today = new Date();
  const dates = Array.from({ length: days }, (_, i) => isoDay(new Date(today.getTime() - (days - 1 - i) * 86_400_000)));
  const impressions = dates.map((day, i) => {
    const weekend = [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
    return Math.round((320 + i * 6) * (weekend ? 0.62 : 1) * (0.85 + random() * 0.3));
  });
  const clicks = impressions.map((value) => Math.round(value * (0.035 + random() * 0.02)));
  const totalClicks = clicks.reduce((sum, value) => sum + value, 0);
  const totalImpressions = impressions.reduce((sum, value) => sum + value, 0);
  return {
    demo: true,
    days: dates,
    clicks,
    impressions,
    totals: { clicks: totalClicks, impressions: totalImpressions, ctr: (totalClicks / totalImpressions) * 100, position: 14.2 },
    topQueries: [
      { query: "wispa digital", clicks: 182, impressions: 640, position: 1.3 },
      { query: "shopify development agency", clicks: 74, impressions: 2310, position: 9.8 },
      { query: "digital agency london", clicks: 51, impressions: 3920, position: 17.4 },
      { query: "ai consultancy uk", clicks: 38, impressions: 1480, position: 12.6 },
      { query: "brand strategy agency", clicks: 22, impressions: 1105, position: 21.9 },
    ],
  };
}
