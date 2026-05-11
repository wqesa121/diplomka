export function extractBearerTokenFromValue(authHeader: string): string {
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return "";
  }

  return authHeader.slice(7).trim();
}

export function buildAllowedMetricsTokens(
  tokensCsv: string,
  legacyToken: string,
): string[] {
  const listFromCsv = tokensCsv
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean);

  if (legacyToken) {
    listFromCsv.push(legacyToken);
  }

  return Array.from(new Set(listFromCsv));
}

export function tokenMatches(
  allowedTokens: string[],
  providedToken: string,
): boolean {
  if (!providedToken) {
    return false;
  }

  return allowedTokens.some((token) => token === providedToken);
}
