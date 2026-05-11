import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/mongodb";
import { incrementCounter, observeLatency } from "@/lib/ops/metrics";

export async function GET() {
  const startedAt = performance.now();
  incrementCounter("ops_ready_requests_total");

  try {
    await connectToDatabase();
    await mongoose.connection.db?.admin().ping();

    return new NextResponse("ready", {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    incrementCounter("ops_ready_failures_total");

    return new NextResponse("not-ready", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } finally {
    observeLatency("ready", performance.now() - startedAt);
  }
}
