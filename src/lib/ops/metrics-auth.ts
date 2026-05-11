import { env } from "@/lib/env";
import {
  buildAllowedMetricsTokens,
  extractBearerTokenFromValue,
  tokenMatches,
} from "@/lib/ops/metrics-token";

function extractBearerToken(headers: Headers): string {
  const authHeader = headers.get("authorization") || "";
  return extractBearerTokenFromValue(authHeader);
}

function getAllowedTokens(): string[] {
  return buildAllowedMetricsTokens(env.METRICS_TOKENS, env.METRICS_TOKEN);
}

export async function isMetricsAccessAllowed(request: Request): Promise<boolean> {
  const headerToken = request.headers.get("x-metrics-token")?.trim() || "";
  const bearerToken = extractBearerToken(request.headers);
  const providedToken = headerToken || bearerToken;
  const allowedTokens = getAllowedTokens();

  if (tokenMatches(allowedTokens, providedToken)) {
    return true;
  }

  const hasSessionCookie =
    request.headers.get("cookie")?.includes("authjs.session-token") ||
    request.headers.get("cookie")?.includes("__Secure-authjs.session-token");

  if (!hasSessionCookie) {
    return false;
  }

  const { auth } = await import("@/auth");
  const session = await auth();
  const isAdmin = session?.user?.role === "admin";
  if (isAdmin) {
    return true;
  }

  return false;
}
