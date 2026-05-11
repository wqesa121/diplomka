import test from "node:test";
import assert from "node:assert/strict";

import {
  buildAllowedMetricsTokens,
  extractBearerTokenFromValue,
  tokenMatches,
} from "@/lib/ops/metrics-token";

test("extractBearerTokenFromValue parses bearer token", () => {
  assert.equal(
    extractBearerTokenFromValue("Bearer alpha-token"),
    "alpha-token",
  );
  assert.equal(extractBearerTokenFromValue("bearer beta"), "beta");
  assert.equal(extractBearerTokenFromValue("Basic abc"), "");
  assert.equal(extractBearerTokenFromValue(""), "");
});

test("buildAllowedMetricsTokens merges csv and legacy token with dedup", () => {
  const tokens = buildAllowedMetricsTokens(
    " active, previous, active ,,  ",
    "legacy",
  );

  assert.deepEqual(tokens, ["active", "previous", "legacy"]);
});

test("tokenMatches verifies provided token against list", () => {
  const tokens = ["token-a", "token-b"];

  assert.equal(tokenMatches(tokens, "token-a"), true);
  assert.equal(tokenMatches(tokens, "token-z"), false);
  assert.equal(tokenMatches(tokens, ""), false);
});
