export const REFRESH_TOKEN_COOKIE_NAME = "cf_refresh_token";
export const REFRESH_TOKEN_COOKIE_PATH = "/api/v1/auth";
export const ACCESS_TOKEN_ALGORITHM = "HS256" as const;
export const REFRESH_TOKEN_BYTES = 48;
export const CSRF_CUSTOM_HEADER = "x-requested-with";

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export const AUTH_RATE_LIMITS = {
  register: { windowMs: 60 * 60 * 1000, max: 10 },
  login: { windowMs: 15 * 60 * 1000, max: 10 },
  refresh: { windowMs: 15 * 60 * 1000, max: 30 },
  changePassword: { windowMs: 15 * 60 * 1000, max: 5 },
} as const;
