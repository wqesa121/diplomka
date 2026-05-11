import { NextResponse } from "next/server";

import { isMetricsAccessAllowed } from "@/lib/ops/metrics-auth";
import { renderPrometheusMetrics } from "@/lib/ops/metrics";

export async function GET(request: Request) {
  const allowed = await isMetricsAccessAllowed(request);
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = renderPrometheusMetrics();

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
