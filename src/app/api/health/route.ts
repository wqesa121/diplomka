import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { env } from "@/lib/env";
import { connectToDatabase } from "@/lib/mongodb";
import { incrementCounter, observeLatency } from "@/lib/ops/metrics";

function basePayload() {
  return {
    service: "NeuraCMS",
    version: env.APP_VERSION,
    buildId: env.APP_BUILD_ID,
    commit: env.APP_GIT_COMMIT,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || "development",
  };
}

export async function GET() {
  const startedAt = performance.now();
  incrementCounter("ops_health_requests_total");

  try {
    await connectToDatabase();

    await mongoose.connection.db?.admin().ping();

    return NextResponse.json(
      {
        status: "ok",
        ...basePayload(),
        checks: {
          mongodb: "ok",
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    incrementCounter("ops_health_failures_total");

    return NextResponse.json(
      {
        status: "degraded",
        ...basePayload(),
        checks: {
          mongodb: "failed",
        },
        error: error instanceof Error ? error.message : "unknown_error",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } finally {
    observeLatency("health", performance.now() - startedAt);
  }
}
