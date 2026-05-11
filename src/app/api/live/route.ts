import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { incrementCounter, observeLatency } from "@/lib/ops/metrics";

export async function GET() {
  const startedAt = performance.now();
  incrementCounter("ops_live_requests_total");

  try {
    return NextResponse.json(
      {
        status: "live",
        service: "NeuraCMS",
        version: env.APP_VERSION,
        buildId: env.APP_BUILD_ID,
        commit: env.APP_GIT_COMMIT,
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } finally {
    observeLatency("live", performance.now() - startedAt);
  }
}
