import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { isMetricsAccessAllowed } from "@/lib/ops/metrics-auth";
import { getCounterSnapshot, resetMetrics } from "@/lib/ops/metrics";
import { writeAuditLog } from "@/lib/security/audit-log";
import { getContextFromHeaders } from "@/lib/security/request-context";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const session = await auth();
  const context = getContextFromHeaders(request.headers);
  const ip = getClientIpFromHeaders(request.headers);

  const rateLimit = checkRateLimit({
    key: `metrics-reset:${ip}`,
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    await writeAuditLog({
      event: "ops.metrics_reset",
      status: "rate_limited",
      context,
      actorId: session?.user?.id ?? "",
      actorEmail: session?.user?.email ?? "",
      metadata: { retryAfterMs: rateLimit.retryAfterMs },
    });

    return NextResponse.json(
      { error: "Too many reset attempts." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rateLimit.retryAfterMs / 1000)),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const allowed = await isMetricsAccessAllowed(request);
  if (!allowed) {
    await writeAuditLog({
      event: "ops.metrics_reset",
      status: "failure",
      context,
      actorId: session?.user?.id ?? "",
      actorEmail: session?.user?.email ?? "",
      metadata: { reason: "forbidden" },
    });

    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const before = getCounterSnapshot();
  resetMetrics();
  const after = getCounterSnapshot();

  await writeAuditLog({
    event: "ops.metrics_reset",
    status: "success",
    context,
    actorId: session?.user?.id ?? "",
    actorEmail: session?.user?.email ?? "",
  });

  return NextResponse.json(
    {
      ok: true,
      message: "metrics reset",
      before,
      after,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
