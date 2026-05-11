type JsonValue = Record<string, unknown>;

type CheckResult = {
  name: string;
  ok: boolean;
  details: string;
};

function pass(name: string, details: string): CheckResult {
  return { name, ok: true, details };
}

function fail(name: string, details: string): CheckResult {
  return { name, ok: false, details };
}

async function readJsonSafe(response: Response): Promise<JsonValue | null> {
  try {
    return (await response.json()) as JsonValue;
  } catch {
    return null;
  }
}

async function checkLive(baseUrl: string): Promise<CheckResult> {
  const response = await fetch(`${baseUrl}/api/live`);
  const payload = await readJsonSafe(response);

  if (response.status !== 200) {
    return fail("live", `expected 200, got ${response.status}`);
  }

  if (!payload || payload.status !== "live") {
    return fail("live", "missing status=live in JSON payload");
  }

  return pass("live", "200 with live payload");
}

async function checkHealth(baseUrl: string): Promise<CheckResult> {
  const response = await fetch(`${baseUrl}/api/health`);
  const payload = await readJsonSafe(response);

  if (![200, 503].includes(response.status)) {
    return fail("health", `expected 200 or 503, got ${response.status}`);
  }

  const status = payload?.status;
  if (status !== "ok" && status !== "degraded") {
    return fail("health", "missing status ok/degraded in JSON payload");
  }

  return pass("health", `${response.status} with ${String(status)} payload`);
}

async function checkReady(baseUrl: string): Promise<CheckResult> {
  const response = await fetch(`${baseUrl}/api/ready`);
  const body = (await response.text()).trim();

  if (![200, 503].includes(response.status)) {
    return fail("ready", `expected 200 or 503, got ${response.status}`);
  }

  if (body !== "ready" && body !== "not-ready") {
    return fail("ready", `unexpected body: ${body}`);
  }

  return pass("ready", `${response.status} with body ${body}`);
}

async function checkMetricsForbidden(baseUrl: string): Promise<CheckResult> {
  const response = await fetch(`${baseUrl}/api/metrics`);

  if (response.status !== 403) {
    return fail("metrics-forbidden", `expected 403, got ${response.status}`);
  }

  return pass("metrics-forbidden", "403 without token");
}

async function checkMetricsWithToken(
  baseUrl: string,
  token: string,
): Promise<CheckResult> {
  const response = await fetch(`${baseUrl}/api/metrics`, {
    headers: {
      "x-metrics-token": token,
    },
  });

  const body = await response.text();

  if (response.status !== 200) {
    return fail("metrics-authorized", `expected 200, got ${response.status}`);
  }

  if (!body.includes("ops_live_requests_total")) {
    return fail("metrics-authorized", "prometheus metric marker not found");
  }

  return pass("metrics-authorized", "200 with prometheus metrics body");
}

async function checkMetricsResetWithToken(
  baseUrl: string,
  token: string,
): Promise<CheckResult> {
  const response = await fetch(`${baseUrl}/api/metrics/reset`, {
    method: "POST",
    headers: {
      "x-metrics-token": token,
    },
  });

  const payload = await readJsonSafe(response);

  if (response.status !== 200) {
    return fail("metrics-reset", `expected 200, got ${response.status}`);
  }

  if (!payload || payload.ok !== true) {
    return fail("metrics-reset", "missing ok=true in reset payload");
  }

  return pass("metrics-reset", "200 with reset confirmation");
}

async function main() {
  const baseUrl = (process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const token = process.env.SMOKE_METRICS_TOKEN || "";

  const checks: Promise<CheckResult>[] = [
    checkLive(baseUrl),
    checkHealth(baseUrl),
    checkReady(baseUrl),
    checkMetricsForbidden(baseUrl),
  ];

  if (token) {
    checks.push(checkMetricsWithToken(baseUrl, token));
    checks.push(checkMetricsResetWithToken(baseUrl, token));
  }

  const results = await Promise.all(checks);

  for (const result of results) {
    const prefix = result.ok ? "PASS" : "FAIL";
    console.log(`[${prefix}] ${result.name}: ${result.details}`);
  }

  const failed = results.filter((result) => !result.ok);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Smoke ops test failed", error);
  process.exit(1);
});
