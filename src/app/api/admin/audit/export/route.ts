import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { writeAuditLog } from "@/lib/security/audit-log";
import { getContextFromHeaders } from "@/lib/security/request-context";
import { checkRateLimit } from "@/lib/security/rate-limit";
import AuditLog from "@/models/AuditLog";

function escapeCsv(value: unknown): string {
  const raw = String(value ?? "");
  return `"${raw.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const session = await auth();
  const context = getContextFromHeaders(request.headers);

  if (!session?.user || session.user.role !== "admin") {
    await writeAuditLog({
      event: "admin.audit_export",
      status: "failure",
      context,
      actorEmail: session?.user?.email ?? "",
      actorId: session?.user?.id ?? "",
      metadata: { reason: "forbidden" },
    });

    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rateLimit = checkRateLimit({
    key: `audit-export:${session.user.id}`,
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    await writeAuditLog({
      event: "admin.audit_export",
      status: "rate_limited",
      context,
      actorId: session.user.id,
      actorEmail: session.user.email ?? "",
      metadata: { retryAfterMs: rateLimit.retryAfterMs },
    });

    return NextResponse.json(
      { error: "Too many export attempts." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rateLimit.retryAfterMs / 1000)),
        },
      },
    );
  }

  const { searchParams } = new URL(request.url);
  const event = searchParams.get("event")?.trim() ?? "";
  const status = searchParams.get("status")?.trim() ?? "";
  const requestId = searchParams.get("requestId")?.trim() ?? "";
  const actorEmail = searchParams.get("actorEmail")?.trim() ?? "";
  const fromHours = Number(searchParams.get("fromHours") ?? "0");

  const filter: Record<string, unknown> = {};

  if (event) {
    filter.event = { $regex: event, $options: "i" };
  }

  if (status) {
    filter.status = status;
  }

  if (requestId) {
    filter.requestId = { $regex: requestId, $options: "i" };
  }

  if (actorEmail) {
    filter.actorEmail = { $regex: actorEmail, $options: "i" };
  }

  if (Number.isFinite(fromHours) && fromHours > 0) {
    filter.createdAt = {
      $gte: new Date(Date.now() - fromHours * 60 * 60 * 1000),
    };
  }

  await connectToDatabase();

  const logs = await AuditLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  await writeAuditLog({
    event: "admin.audit_export",
    status: "success",
    context,
    actorId: session.user.id,
    actorEmail: session.user.email ?? "",
    metadata: {
      rows: logs.length,
      filter: {
        event,
        status,
        requestId,
        actorEmail,
        fromHours,
      },
    },
  });

  const header = [
    "createdAt",
    "event",
    "status",
    "requestId",
    "ip",
    "actorId",
    "actorEmail",
    "userAgent",
    "metadata",
  ];

  const rows = logs.map((log) =>
    [
      log.createdAt instanceof Date
        ? log.createdAt.toISOString()
        : new Date(String(log.createdAt)).toISOString(),
      log.event,
      log.status,
      log.requestId,
      log.ip,
      log.actorId,
      log.actorEmail,
      log.userAgent,
      JSON.stringify(log.metadata ?? {}),
    ]
      .map(escapeCsv)
      .join(","),
  );

  const csv = [header.map(escapeCsv).join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit-logs-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
