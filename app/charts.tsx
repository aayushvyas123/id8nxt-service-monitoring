"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Usage } from "../lib/usage";

export const teal = "#00897c",
  purple = "#7654da",
  blue = "#3174d5";
export function Spark({
  data,
  field,
  color,
}: {
  data: Usage["daily"];
  field: string;
  color: string;
}) {
  return (
    <div aria-hidden className="w-[32%] h-12 min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 4, right: 1, bottom: 1, left: 1 }}
        >
          <defs>
            <linearGradient id={field} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity=".24" />
              <stop offset="100%" stopColor={color} stopOpacity=".01" />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area
            type="monotone"
            dataKey={field}
            stroke={color}
            strokeWidth={1.8}
            fill={"url(#" + field + ")"}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Trend({
  data,
  latency = false,
}: {
  data: Usage;
  latency?: boolean;
}) {
  const names = data.breakdown
    .map((s) => s.name)
    .sort((a, b) => Number(a === "search") - Number(b === "search"));
  const multi = names.length > 1;
  const ticks = data.daily
    .filter((_, i) => [0, 4, 9, 14, 19, 24, 29].includes(i))
    .map((d) => d.date);
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="#e4e8ef" strokeDasharray="4 4" />
      <XAxis
        dataKey="date"
        ticks={ticks}
        tickFormatter={(s) => "Oct " + Number(s.slice(-2))}
        tickMargin={10}
        tickLine={false}
        axisLine={false}
        minTickGap={8}
        fontSize={11}
        stroke="#647187"
      />
      <YAxis
        width={latency ? 54 : 68}
        tickFormatter={(n) =>
          latency ? n.toLocaleString("en-US") : Number(n.toFixed(4)) + "%"
        }
        tickLine={false}
        axisLine={false}
        tickMargin={10}
        fontSize={11}
        stroke="#647187"
      />
      {data.incident && (
        <ReferenceLine
          x={data.incident.split}
          stroke="#ce8a2e"
          strokeDasharray="4 4"
          label={{
            value: "Oct " + Number(data.incident.split.slice(-2)),
            position: "insideTopLeft",
            fill: "#995400",
            fontSize: 11,
            fontWeight: 600,
            offset: 7,
          }}
        />
      )}
      <Tooltip
        labelFormatter={(v) => "October " + Number(String(v).slice(-2))}
        formatter={(v) =>
          latency
            ? Number(v).toLocaleString("en-US") + " ms"
            : Number(v).toFixed(3) + "%"
        }
        contentStyle={{ fontSize: 12, borderRadius: 9, borderColor: "#dde4ec" }}
        itemStyle={{ color: "#34435b", padding: 1 }}
        cursor={{ stroke: "#95a3b5" }}
      />
    </>
  );
  const props = {
    data: data.daily,
    margin: { top: 10, right: 24, bottom: 4, left: 0 },
  };
  return (
    <section className="panel min-w-0 pt-5 pb-4">
      <div className="flex items-center justify-between gap-2 flex-wrap px-5 mb-6">
        <h2>{latency ? "Daily P95 latency (ms)" : "Error rate"}</h2>
        <div className="flex gap-4 text-xs text-slate-600">
          <span>
            <i style={{ background: latency ? purple : teal }} />
            {data.meta.service || (latency ? "search" : "All services")}
          </span>
          {latency && multi && (
            <span>
              <i style={{ background: "#b5c2d2" }} />
              Other services
            </span>
          )}
        </div>
      </div>
      <div className="h-[222px] pr-1 pl-2">
        <ResponsiveContainer width="100%" height="100%">
          {latency ? (
            <LineChart {...props}>
              {axes}
              {names.map((name) => (
                <Line
                  key={name}
                  dataKey={"latency." + name}
                  name={name}
                  type="monotone"
                  stroke={!multi || name === "search" ? purple : "#bdc9d7"}
                  strokeWidth={!multi || name === "search" ? 2.7 : 1.4}
                  dot={false}
                  activeDot={{ r: 3 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          ) : (
            <AreaChart {...props}>
              {axes}
              <defs>
                <linearGradient id="rateFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={teal} stopOpacity=".22" />
                  <stop offset="100%" stopColor={teal} stopOpacity=".015" />
                </linearGradient>
              </defs>
              <Area
                dataKey="errorRate"
                name="Error rate"
                type="monotone"
                stroke={teal}
                strokeWidth={2.6}
                fill="url(#rateFill)"
                isAnimationActive={false}
                dot={false}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
