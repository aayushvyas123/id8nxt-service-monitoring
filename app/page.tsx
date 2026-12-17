"use client";

import { useEffect, useRef, useState } from "react";
import type { Usage } from "../lib/usage";
import { Spark, Trend, teal, purple, blue } from "./charts";

const num = (n: number) => n.toLocaleString("en-US");
const usd = (n: number | null) =>
  n === null
    ? "—"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const pct = (n: number | null, digits = 3) =>
  n === null ? "—" : n.toFixed(digits) + "%";
const ms = (n: number | null) =>
  n === null ? "—" : num(Math.round(n)) + " ms";
const paths = {
  pulse: "M2 12h5l3-9 4 18 3-9h5",
  layers: "m2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  calendar:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4m10-4v4M3 10h18",
  down: "m6 9 6 6 6-6",
  right: "M4 12h16m-6-6 6 6-6 6",
  rate: "M5 19 19 5M9 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m11 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
  spend: "M12 2v20m5-16H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H6",
  warning:
    "M10.3 4a2 2 0 0 1 3.4 0L22 18a2 2 0 0 1-1.7 3H3.7A2 2 0 0 1 2 18z M12 10v4m0 3v.2",
  close: "M6 6l12 12m0-12L6 18",
  shield: "M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6",
};
function Icon({
  name,
  size = 17,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  );
}

function Quality({ q }: { q: Usage["quality"] }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        onClick={() => ref.current?.showModal()}
        className="flex items-center gap-2 text-[13px] font-medium text-slate-100 hover:underline"
      >
        <Icon name="shield" />
        Data quality
        <span className="size-2 rounded-full bg-amber-400" />
      </button>
      <dialog ref={ref} aria-label="Dataset quality">
        <div className="flex justify-between items-center">
          <h2>Data quality · All services</h2>
          <button aria-label="Close" onClick={() => ref.current?.close()}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <p>
          {q.confirmed} of {q.raw} rows included. Dates sorted after{" "}
          {q.inversions} ordering inversion.
        </p>
        {q.unconfirmed.map((r) => (
          <div key={r.date}>
            <b>Unconfirmed service · {r.date}</b>
            <p>
              {r.service} ({r.region}) was set aside with {num(r.requests)}{" "}
              requests, {num(r.errors)} errors, {ms(r.p95_ms)} P95 and{" "}
              {usd(r.cost_usd)} cost. A payments-api row already exists. The
              values resemble the missing web-gateway observation, but
              attribution needs confirmation.
            </p>
          </div>
        ))}
        {q.duplicates.map((r) => (
          <div key={r.date}>
            <b>Exact duplicate · {r.date}</b>
            <p>Counted the identical {r.service} record once.</p>
          </div>
        ))}
        {q.negative.map((r) => (
          <div key={r.date}>
            <b>Unverified cost · {r.date}</b>
            <p>
              Excluded {usd(r.cost_usd)} from {r.service} spend pending billing
              review. All other measurements count.
            </p>
          </div>
        ))}
        <b>Missing latency</b>
        {q.missing.map((r) => (
          <p key={r.date}>
            {r.date} · {r.service} has a gap in P95 only.
          </p>
        ))}
      </dialog>
    </>
  );
}

function Dashboard({
  data,
  select,
}: {
  data: Usage;
  select: (s: string) => void;
}) {
  const { summary: s, meta, incident, breakdown } = data;
  const cards = [
    [
      "rate",
      "Error rate",
      pct(s.errorRate),
      num(s.errors) + " errors · " + num(s.requests) + " requests",
      teal,
      "errorRate",
    ],
    [
      "time",
      meta.service ? "Mean daily P95" : "Highest mean daily P95",
      ms(s.meanP95),
      s.latencyService + " · " + s.latencyCount + " days",
      purple,
      "highestP95",
    ],
    [
      "spend",
      "Recorded spend",
      usd(s.spend),
      s.costCount + " valid cost observations",
      blue,
      "spend",
    ],
  ] as const;
  return (
    <>
      <header className="bg-[#101e33] text-white">
        <div className="wrap h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#53e1c5] text-[#102638] rounded-lg p-1.5">
              <Icon name="pulse" size={21} />
            </div>
            <strong className="tracking-tight text-lg">ID8NXT</strong>
            <span className="hidden sm:block text-slate-300 border-l border-slate-600 ml-3 pl-5 text-sm">
              Operations
            </span>
          </div>
          <Quality q={data.quality} />
        </div>
      </header>
      <main className="wrap py-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[29px] tracking-[-.04em] font-bold">
            Service overview
          </h1>
          <div className="flex items-center flex-wrap gap-3 max-sm:w-full justify-between">
            <span className="flex items-center gap-2 text-slate-600 text-[13px]">
              <Icon name="calendar" />
              Oct 1–30, 2026
            </span>
            <div className="relative">
              <span className="absolute top-3 left-3 pointer-events-none z-10">
                <Icon name="layers" />
              </span>
              <select
                aria-label="Service"
                value={meta.service ?? ""}
                onChange={(e) => select(e.target.value)}
                className="appearance-none bg-white rounded-lg border border-slate-300 h-10 pl-9 pr-9 text-[13px] font-medium"
              >
                <option value="">All services</option>
                {meta.services.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <span className="absolute top-3 right-3 pointer-events-none">
                <Icon name="down" />
              </span>
            </div>
          </div>
        </div>
        {incident && (
          <aside className="flex flex-wrap gap-3 items-center border border-[#f4d395] bg-[#fff8eb] rounded-xl px-5 py-4">
            <div className="text-amber-700 self-start mt-0.5">
              <Icon name="warning" size={21} />
            </div>
            <div className="flex-1 min-w-[190px]">
              <h2 className="text-[15px] text-amber-950">
                Search slowed down on Oct {Number(incident.split.slice(-2))}
              </h2>
              <p className="text-[#79522b] text-[13px] mt-1 leading-6">
                <span className="block sm:inline">Oct 1–20 vs. Oct 21–30</span>
                <span className="inline-block sm:ml-4 mr-4">
                  Mean daily P95{" "}
                  <strong>
                    {ms(incident.baseline.meanP95)} →{" "}
                    {ms(incident.recent.meanP95)}
                  </strong>
                </span>
                <span className="inline-block">
                  Error rate{" "}
                  <strong>
                    {pct(incident.baseline.errorRate, 2)} →{" "}
                    {pct(incident.recent.errorRate, 2)}
                  </strong>
                </span>
              </p>
            </div>
            <button
              className="max-sm:ml-8 bg-white/80 flex items-center gap-2 text-amber-900 text-[13px] font-semibold px-3 py-2 rounded-lg border border-[#ebc783]"
              onClick={() => select(meta.service ? "" : "search")}
            >
              {meta.service ? "All services" : "View search"}{" "}
              <Icon name="right" size={15} />
            </button>
          </aside>
        )}
        {s.days < meta.days && (
          <p className="text-amber-800">
            Coverage is {s.days} of {meta.days} days. See Data quality for
            exclusions.
          </p>
        )}
        {!s.days ? (
          <p>No confirmed usage records.</p>
        ) : (
          <>
            <div className="grid md:grid-cols-3 gap-4">
              {cards.map(([icon, label, value, caption, color, field]) => (
                <section className="panel p-4 lg:p-5 min-w-0" key={icon}>
                  <div className="flex items-center gap-2 text-[13px] text-slate-600 font-medium">
                    <span
                      className="rounded-lg p-1.5"
                      style={{ background: color + "13", color }}
                    >
                      <Icon name={icon} />
                    </span>
                    {label}
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <strong className="text-[clamp(23px,2.35vw,32px)] tracking-[-.045em] font-semibold">
                      {value}
                    </strong>
                    <Spark data={data.daily} field={field} color={color} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{caption}</p>
                </section>
              ))}
            </div>
            <div className="grid min-[900px]:grid-cols-2 gap-4">
              <Trend data={data} />
              <Trend data={data} latency />
            </div>
            <section className="panel overflow-hidden">
              <div className="flex justify-between items-center px-5 py-4">
                <h2>Service breakdown</h2>
                <span className="text-xs text-slate-500">
                  {breakdown.length} {meta.service ? "service" : "services"}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      {[
                        "Service",
                        "Region",
                        "Days",
                        "Requests",
                        "Errors",
                        "Error rate ↓",
                        "Mean daily P95",
                        "Spend",
                      ].map((t) => (
                        <th key={t}>{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.map((r) => (
                      <tr key={r.name} className="bg-white hover:bg-slate-50">
                        <td>
                          <button
                            className="text-teal-800 font-semibold hover:underline"
                            onClick={() => {
                              select(r.name);
                              window.scrollTo(0, 0);
                            }}
                          >
                            {r.name}
                          </button>
                        </td>
                        <td className="text-slate-500">{r.region}</td>
                        <td
                          className={r.days < meta.days ? "text-amber-700" : ""}
                        >
                          {r.days}/{meta.days}
                        </td>
                        <td>{num(r.requests)}</td>
                        <td>{num(r.errors)}</td>
                        <td className="font-semibold">
                          <div className="flex items-center justify-end gap-2">
                            {!meta.service &&
                              r.errorRate !== null &&
                              !!breakdown[0].errorRate && (
                                <span
                                  aria-hidden
                                  className="w-12 h-1.5 bg-teal-50 rounded-full overflow-hidden"
                                >
                                  <span
                                    className="block h-full bg-teal-600 rounded-full"
                                    style={{
                                      width:
                                        (100 * r.errorRate) /
                                          breakdown[0].errorRate +
                                        "%",
                                    }}
                                  />
                                </span>
                              )}
                            <span className="w-14">{pct(r.errorRate)}</span>
                          </div>
                        </td>
                        <td>{ms(r.meanP95)}</td>
                        <td>{usd(r.spend)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="text-xs text-slate-500 leading-5">
              Mean daily P95 averages available daily percentiles. Spend
              excludes unverified costs. Data quality lists all exclusions.
            </p>
          </>
        )}
      </main>
    </>
  );
}

export default function Page() {
  const [filter, setFilter] = useState("");
  const [data, setData] = useState<Usage>();
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    fetch(
      "/api/usage" + (filter ? "?service=" + encodeURIComponent(filter) : ""),
      { signal: controller.signal },
    )
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [filter, attempt]);
  if (error)
    return (
      <main className="p-12 text-center" role="alert">
        Couldn’t load usage.{" "}
        <button className="underline" onClick={() => retry((n) => n + 1)}>
          Retry
        </button>
      </main>
    );
  if (!data)
    return (
      <main role="status" className="p-12 text-center">
        Loading service data…
      </main>
    );
  return <Dashboard data={data} select={setFilter} />;
}
