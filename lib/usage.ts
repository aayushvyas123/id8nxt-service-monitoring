import source from "../data/service-usage.json";
import { clean, type RecordRow, services } from "./clean";

export function summarize(rows: RecordRow[]) {
  const requests = rows.reduce((n, r) => n + r.requests, 0);
  const errors = rows.reduce((n, r) => n + r.errors, 0);
  const times = rows.flatMap((r) => (r.p95_ms === null ? [] : [r.p95_ms]));
  const costs = rows.filter((r) => r.cost_usd >= 0);
  return {
    requests,
    errors,
    errorRate: requests ? (errors * 100) / requests : null,
    meanP95: times.length
      ? times.reduce((n, t) => n + t, 0) / times.length
      : null,
    spend: costs.length
      ? costs.reduce((n, r) => n + Math.round(r.cost_usd * 100), 0) / 100
      : null,
    costCount: costs.length,
    latencyCount: times.length,
    days: new Set(rows.map((r) => r.date)).size,
  };
}

export function usage(service: string | null) {
  const { rows, dates, quality } = clean(source);
  const selected = rows.filter((r) => !service || r.service === service);
  const breakdown = (service ? [service] : services)
    .map((name) => {
      const records = selected.filter((r) => r.service === name);
      return { name, region: records[0]?.region, ...summarize(records) };
    })
    .sort((a, b) => (b.errorRate ?? -1) - (a.errorRate ?? -1));
  const highest = breakdown.reduce((a, b) =>
    (a.meanP95 ?? -1) >= (b.meanP95 ?? -1) ? a : b,
  );
  const daily = dates.map((date) => {
    const records = selected.filter((r) => r.date === date);
    const { errorRate, spend } = summarize(records);
    const latency = Object.fromEntries(
      records.map((r) => [r.service, r.p95_ms]),
    );
    return {
      date,
      errorRate,
      spend,
      latency,
      highestP95: latency[highest.name] ?? null,
    };
  });
  const search = rows.filter((r) => r.service === "search");
  const split = dates.at(-10)!;
  const baseline = summarize(search.filter((r) => r.date < split));
  const recent = summarize(search.filter((r) => r.date >= split));
  const incident =
    (!service || service === "search") &&
    baseline.days === 20 &&
    recent.days === 10 &&
    recent.meanP95 !== null &&
    baseline.meanP95 !== null &&
    recent.meanP95 > baseline.meanP95 &&
    recent.errorRate !== null &&
    baseline.errorRate !== null &&
    recent.errorRate > baseline.errorRate
      ? { baseline, recent, split }
      : null;
  const totals = summarize(selected);
  return {
    meta: {
      service,
      services,
      days: dates.length,
      start: dates[0],
      end: dates.at(-1)!,
    },
    summary: {
      ...totals,
      meanP95: highest.meanP95,
      latencyService: highest.name,
      latencyCount: highest.latencyCount,
    },
    daily,
    breakdown,
    quality,
    incident,
  };
}
export type Usage = ReturnType<typeof usage>;
