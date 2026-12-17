# ID8NXT service overview

[![Tests and build](https://github.com/aayushvyas123/id8nxt-service-monitoring/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/aayushvyas123/id8nxt-service-monitoring/actions/workflows/ci.yml)

Monitor reliability, latency and infrastructure spend across eight services from October 1–30, 2026.

**Search slowed down on October 21.** Mean daily P95 rose from 244 ms to 876 ms and the error rate rose from 0.61% to 2.19% in the final ten days compared with the first twenty. Average daily traffic changed by just 0.6%.

![Service overview showing the October 21 search slowdown, error rate and latency charts, and all eight services ranked by error rate](docs/dashboard.jpg)

Choose **View search** to isolate the slowdown. Select any service in the table to inspect its daily measurements. **Data quality** explains which observations were excluded and why.

## Quick start

Extract the ZIP into an empty folder. Open a terminal in the folder containing `package.json` and `compose.yaml`. Choose one option below. The first install needs internet access. Both options serve the UI and API at [localhost:3000](http://localhost:3000) by default, with no database, secrets or extra backend.

### Docker Compose

Start Docker Desktop or Docker Engine with the Docker Compose plugin (use `docker compose version` to check), then run

```sh
docker compose up --build --wait
```

The first run downloads Node 22 and the locked dependencies, builds a standalone production image and waits for the API health check. The container runs as a non-root user and binds to localhost. Node.js is only needed inside Docker.

- Pause with `docker compose stop` and resume quickly with `docker compose start`.
- Use `docker compose down` to remove the container. Run `docker compose up --wait` to reuse the built image.
- Repeat the build command after changing the source or JSON.
- If port 3000 is busy, use `DASHBOARD_PORT=4302 docker compose up --build --wait` on macOS or Linux and visit [localhost:4302](http://localhost:4302). In PowerShell set `$env:DASHBOARD_PORT = '4302'` before running Compose. Keep the same port setting for subsequent `up` commands.

### Local Node.js

Use Node.js 22.13+ and npm. Install dependencies once, then start development mode.

```sh
npm ci
npm run dev
```

If port 3000 is occupied, replace the second command with `npm run dev -- --port 4301` and open [localhost:4301](http://localhost:4301). For subsequent starts, skip `npm ci`.

Stop the development server with Ctrl+C before building. From the same folder with dependencies installed, run

```sh
npm test
npm run build
npm start
```

For an alternate production port use `npm start -- --port 4301`. Stop with Ctrl+C.

### Check the running app

Open the dashboard at the chosen port. The overview should show eight services and $16,713.25 in recorded spend. Select **View search** to see 6,930,654 requests. Open `/api/usage?service=search` on the same host and port to check the JSON response.

## Design and API

Next.js App Router hosts the TypeScript UI and the REST endpoint in one process. Tailwind handles styling and Recharts renders trends. The server imports the unchanged JSON from `data/service-usage.json`. For 241 static observations, validating and aggregating in memory per request keeps the implementation small. Rebuild after changing bundled data.

- `GET /api/usage` returns an overview of eight confirmed services.
- `GET /api/usage?service=search` returns a filtered view. Use one exact identifier from `meta.services`.
- Invalid, empty, repeated or unconfirmed service filters return HTTP 400. A schema failure or conflicting confirmed daily records return HTTP 500.

The JSON contains `meta`, `summary`, `daily`, `breakdown`, `incident` and dataset-wide `quality`. Error rates are percentages, latency is in milliseconds and spend is in USD. Missing measurements are null or absent from the day's latency map. All dates remain on the chart axis.

## Data decisions

Zod checks calendar dates, labels, integer counts, errors within requests, nullable nonnegative latency and finite costs. The source has one region per service. The dashboard assumes this grain and the supplied October window. Multiple regions would require separate latency series or underlying distributions.

| Observation | Treatment |
| --- | --- |
| Identical payments-api rows on Oct 12 | Count once using all seven fields. |
| Payments-API on Oct 19 | Quarantine the entire row. A confirmed payments-api record already exists. Its 588,035 requests and 46 ms P95 resemble the missing web-gateway row, but the source cannot confirm ownership. Preserve the original in quality.unconfirmed. |
| Null P95 on Oct 5 for media-resize and Oct 15 for auth-api | Leave gaps and retain all other fields. |
| Search cost of −$130.28 on Oct 9 | Exclude only this cost pending verification of a possible credit. |
| Oct 25 ledger follows Oct 26 records | Sort by date, service and region before charting. |

The result has 239 confirmed rows, 237 latency readings and 238 accepted costs. Gateway covers 29 days. Comparisons on Oct 19 use incomplete fleet coverage.

## Reading the metrics

- **Error rate** uses 100 × total errors / total requests. Zero requests yields null. The overview has 167,518 errors across 44,229,319 requests (0.379%).
- **Mean daily P95** averages valid daily readings for one service. The overview shows the highest service mean and its sparkline. A true period P95 cannot be recovered from daily percentiles. The chart highlights search and shows other services in gray.
- **Recorded spend** sums valid amounts in integer cents ($16,713.25). Missing or excluded amounts are never replaced with zero.

Search's mean daily P95 rose from 244.4 to 876.3 ms and its weighted error rate rose from 0.611% to 2.191%. Daily traffic changed by only about 0.6%. Investigate releases and dependency health around Oct 21. The banner appears when both measures increase across the first 20 and last 10 days of this snapshot. This comparison establishes neither cause nor an SLA violation.

## Verification

Vitest covers the cleaning policy, totals, missing-day behavior, period comparison, malformed data, conflicting records and route responses. See `tests/usage.test.ts`. The build runs TypeScript checks.
