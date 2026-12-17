import { z } from "zod";

const recordSchema = z
  .strictObject({
    date: z.iso.date(),
    service: z.string().regex(/\S/),
    region: z.string().min(1),
    requests: z.int().nonnegative(),
    errors: z.int().nonnegative(),
    p95_ms: z.number().nonnegative().nullable(),
    cost_usd: z.number(),
  })
  .refine((row) => row.errors <= row.requests);

export type RecordRow = z.infer<typeof recordSchema>;
export const services = [
  "auth-api",
  "ledger",
  "media-resize",
  "notifications",
  "payments-api",
  "reports",
  "search",
  "web-gateway",
];

export function clean(input: unknown) {
  const raw = z.array(recordSchema).nonempty().parse(input);
  const unique = new Set<string>();
  const keys = new Set<string>();
  const duplicates: RecordRow[] = [];
  const unconfirmed: RecordRow[] = [];
  const rows: RecordRow[] = [];
  for (const row of raw) {
    const fingerprint = JSON.stringify(row);
    if (unique.has(fingerprint)) {
      duplicates.push(row);
      continue;
    }
    unique.add(fingerprint);
    // Exact allowlist. The mixed-case label collides with a confirmed payment day.
    if (!services.includes(row.service)) {
      unconfirmed.push(row);
      continue;
    }
    const key = JSON.stringify([row.date, row.service, row.region]);
    if (keys.has(key))
      throw new Error("Conflicting daily observations: " + key);
    keys.add(key);
    rows.push(row);
  }
  rows.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.service.localeCompare(b.service) ||
      a.region.localeCompare(b.region),
  );
  const quality = {
    raw: raw.length,
    confirmed: rows.length,
    duplicates,
    unconfirmed,
    missing: rows.filter((r) => r.p95_ms === null),
    negative: rows.filter((r) => r.cost_usd < 0),
    inversions: raw.filter((r, i) => i > 0 && r.date < raw[i - 1].date).length,
  };
  return { rows, quality, dates: [...new Set(raw.map((r) => r.date))].sort() };
}
