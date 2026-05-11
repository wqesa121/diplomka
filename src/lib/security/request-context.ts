import { headers } from "next/headers";

export type SecurityRequestContext = {
  requestId: string;
  ip: string;
  userAgent: string;
};

function createRequestId(): string {
  return crypto.randomUUID();
}

export function getContextFromHeaders(headersObject: Headers): SecurityRequestContext {
  const requestId = headersObject.get("x-request-id") || createRequestId();
  const forwarded = headersObject.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    headersObject.get("x-real-ip") ||
    "unknown-ip";
  const userAgent = headersObject.get("user-agent") || "unknown-agent";

  return {
    requestId,
    ip,
    userAgent,
  };
}

export async function getServerActionContext(): Promise<SecurityRequestContext> {
  const headersStore = await headers();
  return getContextFromHeaders(headersStore);
}
