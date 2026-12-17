import { expect, test } from "vitest";
import { clean } from "../lib/clean";
import { summarize, usage } from "../lib/usage";
import { GET } from "../app/api/usage/route";
import raw from "../data/service-usage.json";

const all = usage(null);
const api = (query = "") =>
  GET(new Request("http://localhost/api/usage" + query));

test("deduplicates identical observations and isolates the unknown label", () => {
  expect(all.quality).toMatchObject({
    raw: 241,
    confirmed: 239,
    inversions: 1,
  });
  expect(all.quality.duplicates).toMatchObject([
    { date: "2026-10-12", service: "payments-api" },
  ]);
  expect(all.quality.unconfirmed).toMatchObject([
    { service: "Payments-API", requests: 588035 },
  ]);
  expect(usage("payments-api").summary.days).toBe(30);
  expect(usage("web-gateway").summary.days).toBe(29);
});
test("preserves missing observations and sorts all dates", () => {
  const gateway = usage("web-gateway");
  expect(gateway.daily.map((r) => r.date)).toEqual(
    Array.from(
      { length: 30 },
      (_, i) => "2026-10-" + String(i + 1).padStart(2, "0"),
    ),
  );
  expect(gateway.daily[18]).toMatchObject({
    errorRate: null,
    highestP95: null,
    spend: null,
  });
  expect(usage("auth-api").daily[14].highestP95).toBeNull();
  expect(usage("media-resize").daily[4].highestP95).toBeNull();
  expect(all.breakdown.reduce((n, s) => n + s.latencyCount, 0)).toBe(237);
});
test("drops only the questionable cost", () => {
  expect(usage("search").daily[8]).toMatchObject({
    spend: null,
    highestP95: 248,
    errorRate: (1695 * 100) / 273809,
  });
  expect(all.summary).toMatchObject({
    requests: 44229319,
    errors: 167518,
    costCount: 238,
    spend: 16713.25,
  });
});
test("uses a ratio of totals and avoids undefined division", () => {
  expect(all.summary.errorRate).toBeCloseTo(0.378748766, 8);
  expect(
    summarize([{ ...raw[0], requests: 0, errors: 0 }]).errorRate,
  ).toBeNull();
  expect(summarize([]).meanP95).toBeNull();
});
test("compares the last ten days to the first twenty", () => {
  expect(all.incident?.baseline.meanP95).toBe(244.4);
  expect(all.incident?.recent.meanP95).toBe(876.3);
  expect(all.incident?.recent.errorRate).toBeCloseTo(2.191, 3);
  expect(usage("ledger").incident).toBeNull();
});
test("fails on conflicting measurements or malformed counts", () => {
  expect(() => clean([raw[0], { ...raw[0], errors: 2 }])).toThrow();
  expect(() => clean([{ ...raw[0], requests: 1 }])).toThrow();
});
test("serves the overview and filters by exact identifier", async () => {
  expect((await api().json()).breakdown).toHaveLength(8);
  const data = await api("?service=search").json();
  expect(data.breakdown).toMatchObject([{ name: "search", days: 30 }]);
  expect(data.daily).toHaveLength(30);
});
test.each(["Payments-API", "unknown", "", "ledger&service=search"])(
  "rejects %s",
  (value) => {
    expect(api("?service=" + value).status).toBe(400);
  },
);
