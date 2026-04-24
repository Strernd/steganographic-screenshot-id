export const latencyPercentiles24h = Array.from({ length: 24 }, (_, hour) => ({
  hour: `${String(hour).padStart(2, "0")}:00`,
  p50: 118 + (hour % 5) * 4 + Math.floor(hour / 6) * 3,
  p95: 226 + (hour % 6) * 8 + Math.floor(hour / 4) * 6,
  p99: 310 + (hour % 7) * 10 + Math.floor(hour / 3) * 7,
}));
