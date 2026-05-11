import { connectToDatabase } from "@/lib/mongodb";
import AuditLog from "@/models/AuditLog";
import type { SecurityRequestContext } from "@/lib/security/request-context";

type AuditStatus = "success" | "failure" | "rate_limited";

type AuditInput = {
  event: string;
  status: AuditStatus;
  context: SecurityRequestContext;
  actorId?: string;
  actorEmail?: string;
  metadata?: Record<string, unknown>;
};

export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await connectToDatabase();

    await AuditLog.create({
      event: input.event,
      status: input.status,
      requestId: input.context.requestId,
      ip: input.context.ip,
      userAgent: input.context.userAgent,
      actorId: input.actorId ?? "",
      actorEmail: input.actorEmail ?? "",
      metadata: input.metadata ?? {},
    });
  } catch (error) {
    console.error("Failed to write audit log", {
      event: input.event,
      status: input.status,
      requestId: input.context.requestId,
      error: error instanceof Error ? error.message : "unknown-error",
    });
  }
}
