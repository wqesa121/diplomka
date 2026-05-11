const SECONDS_IN_DAY = 24 * 60 * 60;

const DEFAULT_AUDIT_LOG_TTL_DAYS = 180;
const DEFAULT_AUDIT_PRESET_TTL_DAYS = 365;

function parsePositiveInteger(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

export const AUDIT_LOG_TTL_DAYS = parsePositiveInteger(
  process.env.AUDIT_LOG_TTL_DAYS,
  DEFAULT_AUDIT_LOG_TTL_DAYS,
);

export const AUDIT_PRESET_TTL_DAYS = parsePositiveInteger(
  process.env.AUDIT_PRESET_TTL_DAYS,
  DEFAULT_AUDIT_PRESET_TTL_DAYS,
);

export const AUDIT_LOG_TTL_SECONDS = AUDIT_LOG_TTL_DAYS * SECONDS_IN_DAY;
export const AUDIT_PRESET_TTL_SECONDS = AUDIT_PRESET_TTL_DAYS * SECONDS_IN_DAY;
