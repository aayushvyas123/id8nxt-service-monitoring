import { services } from "../../../lib/clean";
import { usage } from "../../../lib/usage";

export function GET(request: Request) {
  const filters = new URL(request.url).searchParams.getAll("service");
  if (
    filters.length > 1 ||
    (filters.length && !services.includes(filters[0]))
  ) {
    return Response.json(
      {
        error:
          filters[0] === "Payments-API"
            ? "Payments-API is unconfirmed and excluded from totals."
            : "Choose one confirmed service.",
        services,
      },
      { status: 400 },
    );
  }
  try {
    return Response.json(usage(filters[0] ?? null));
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Could not validate usage data." },
      { status: 500 },
    );
  }
}
