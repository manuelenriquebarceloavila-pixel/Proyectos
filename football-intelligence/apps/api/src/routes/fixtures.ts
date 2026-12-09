import { Router } from "express";
import { configuredProviders } from "../providers";

export const fixturesRouter = Router();

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

fixturesRouter.get("/", async (request, response) => {
  const dateFrom = request.query.dateFrom;
  const dateTo = request.query.dateTo ?? dateFrom;

  if (!isIsoDate(dateFrom) || !isIsoDate(dateTo) || dateFrom > dateTo) {
    response.status(400).json({ error: "INVALID_DATE_RANGE", message: "Use dateFrom/dateTo in YYYY-MM-DD format." });
    return;
  }

  const providers = configuredProviders();
  if (providers.length === 0) {
    response.status(503).json({
      error: "NO_PROVIDERS_CONFIGURED",
      message: "Configure at least one football data provider in the API environment."
    });
    return;
  }

  const settled = await Promise.allSettled(providers.map((provider) =>
    provider.getFixtures({ dateFrom, dateTo: dateTo as string })
  ));
  const fixtures = settled.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  const providerErrors = settled.flatMap((result, index) =>
    result.status === "rejected"
      ? [{ provider: providers[index].name, message: "Provider unavailable; see server logs." }]
      : []
  );

  // Keep provider payloads internal; expose only the stable normalized contract.
  const publicFixtures = fixtures.map(({ raw: _raw, ...fixture }) => fixture);
  response.status(providerErrors.length === providers.length ? 502 : 200).json({
    fixtures: publicFixtures,
    providersQueried: providers.length,
    providersFailed: providerErrors,
    partial: providerErrors.length > 0
  });
});
