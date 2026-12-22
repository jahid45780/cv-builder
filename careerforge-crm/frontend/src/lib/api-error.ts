import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { ApiErrorResponse, NormalizedApiError } from "@/types/api";

const DEFAULT_STATUS_MESSAGES: Record<number, string> = {
  400: "Please check your input and try again.",
  401: "Your session has expired. Please sign in again.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource could not be found.",
  409: "This request conflicts with an existing record.",
  422: "Some submitted values are invalid. Please review and try again.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on the server. Please try again later.",
  502: "The server is temporarily unavailable. Please try again shortly.",
  503: "The service is temporarily unavailable. Please try again shortly.",
};

function isApiErrorEnvelope(data: unknown): data is ApiErrorResponse {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const candidate = data as Record<string, unknown>;
  if (candidate.success !== false || typeof candidate.error !== "object" || !candidate.error) {
    return false;
  }
  const errObj = candidate.error as Record<string, unknown>;
  return typeof errObj.code === "string" && typeof errObj.message === "string";
}

function extractFieldErrors(details: unknown): Record<string, string[]> | undefined {
  if (typeof details !== "object" || details === null || Array.isArray(details)) {
    return undefined;
  }
  const record = details as Record<string, unknown>;
  const fieldErrors: Record<string, string[]> = {};
  let hasAny = false;

  for (const [key, value] of Object.entries(record)) {
    if (Array.isArray(value)) {
      const messages = value.filter((item): item is string => typeof item === "string");
      if (messages.length > 0) {
        fieldErrors[key] = messages;
        hasAny = true;
      }
    }
  }

  return hasAny ? fieldErrors : undefined;
}

/**
 * Converts RTK Query errors into safe, user-facing NormalizedApiError objects.
 * Never surfaces backend stack traces or raw sensitive payloads.
 */
export function normalizeApiError(error: FetchBaseQueryError | unknown): NormalizedApiError {
  if (typeof error !== "object" || error === null) {
    return {
      status: "CUSTOM_ERROR",
      code: "UNKNOWN_ERROR",
      message: "An unexpected error occurred. Please try again.",
      retryable: false,
    };
  }

  const candidate = error as Partial<NormalizedApiError>;
  if (
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    typeof candidate.retryable === "boolean" &&
    candidate.status !== undefined
  ) {
    return candidate as NormalizedApiError;
  }

  const fetchError = error as FetchBaseQueryError;

  if (typeof fetchError.status === "number") {
    const status = fetchError.status;
    if (isApiErrorEnvelope(fetchError.data)) {
      const fieldErrors = extractFieldErrors(fetchError.data.error.details);
      const safeServerMessage =
        status >= 500
          ? (DEFAULT_STATUS_MESSAGES[status] ?? DEFAULT_STATUS_MESSAGES[500]!)
          : fetchError.data.error.message;

      return {
        status,
        code: fetchError.data.error.code,
        message: safeServerMessage,
        ...(fieldErrors ? { fieldErrors } : {}),
        retryable: status === 429 || status >= 502,
      };
    }

    return {
      status,
      code: `HTTP_${status}`,
      message: DEFAULT_STATUS_MESSAGES[status] ?? "Request failed. Please try again.",
      retryable: status === 429 || status >= 502,
    };
  }

  switch (fetchError.status) {
    case "FETCH_ERROR":
      return {
        status: "FETCH_ERROR",
        code: "NETWORK_ERROR",
        message: "Unable to reach the server. Please check your connection and try again.",
        retryable: true,
      };
    case "TIMEOUT_ERROR":
      return {
        status: "TIMEOUT_ERROR",
        code: "REQUEST_TIMEOUT",
        message: "The request timed out. Please try again.",
        retryable: true,
      };
    case "PARSING_ERROR":
      return {
        status: "PARSING_ERROR",
        code: "INVALID_RESPONSE",
        message: "Received an unexpected response from the server.",
        retryable: false,
      };
    default:
      return {
        status: "CUSTOM_ERROR",
        code: "UNKNOWN_ERROR",
        message: "An unexpected error occurred. Please try again.",
        retryable: false,
      };
  }
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (!error) {
    return fallback;
  }
  return normalizeApiError(error).message || fallback;
}
