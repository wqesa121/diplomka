import { NextResponse } from "next/server";

import { writeAuditLog } from "@/lib/security/audit-log";
import { getContextFromHeaders } from "@/lib/security/request-context";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const context = getContextFromHeaders(request.headers);
  const ip = getClientIpFromHeaders(request.headers);
  const rateLimit = checkRateLimit({
    key: `csp-report:${ip}`,
    limit: 60,
    windowMs: 60 * 1000,
  });

  if (!rateLimit.allowed) {
    await writeAuditLog({
      event: "security.csp_report",
      status: "rate_limited",
      context,
      metadata: { retryAfterMs: rateLimit.retryAfterMs },
    });

    return NextResponse.json(
      { error: "Too many CSP reports." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rateLimit.retryAfterMs / 1000)),
        },
      },
    );
  }

  let payload: unknown = null;

  try {
    payload = await request.json();
  } catch {
    payload = await request.text();
  }

  const normalized =
    typeof payload === "object" && payload !== null && "csp-report" in payload
      ? (payload as { "csp-report": unknown })["csp-report"]
      : payload;

  console.warn("CSP violation report", {
    ip,
    report: normalized,
  });

  await writeAuditLog({
    event: "security.csp_report",
    status: "success",
    context,
    metadata: {
      report:
        typeof normalized === "string"
          ? normalized.slice(0, 500)
          : normalized,
    },
  });

  return NextResponse.json({ ok: true });
}
