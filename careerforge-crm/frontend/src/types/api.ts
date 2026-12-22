/**
 * Shared API envelope, pagination, and enum types aligned with the CareerForge CRM backend.
 * Keep date fields as ISO-8601 strings because JSON payloads serialize Dates to strings.
 */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta: PaginationMeta | null;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, string[] | undefined> | unknown;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorPayload;
}

export interface NormalizedApiError {
  status: number | "FETCH_ERROR" | "PARSING_ERROR" | "TIMEOUT_ERROR" | "CUSTOM_ERROR";
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
  retryable: boolean;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta | null;
}

export type SortDirection = "asc" | "desc";

export type UserRole = "USER" | "ADMIN";

export type CVStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type CVSectionType =
  | "SUMMARY"
  | "EXPERIENCE"
  | "EDUCATION"
  | "SKILLS"
  | "PROJECTS"
  | "CERTIFICATIONS"
  | "LANGUAGES"
  | "SOCIAL_LINKS"
  | "CUSTOM";

export type EmploymentType =
  "FULL_TIME" | "PART_TIME" | "CONTRACT" | "FREELANCE" | "INTERNSHIP" | "TEMPORARY" | "OTHER";

export type ApplicationStatus =
  "WISHLIST" | "APPLIED" | "ASSESSMENT" | "INTERVIEW" | "OFFER" | "REJECTED" | "WITHDRAWN";

export type InterviewType =
  "PHONE_SCREEN" | "TECHNICAL" | "SYSTEM_DESIGN" | "BEHAVIORAL" | "PANEL" | "FINAL" | "OTHER";

export type InterviewOutcome = "PENDING" | "PASSED" | "FAILED" | "RESCHEDULED" | "CANCELLED";

export type GoalStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "PAUSED";
