import type { ApplicationStatus } from "@prisma/client";

export const APPLICATION_PIPELINE_ORDER: readonly ApplicationStatus[] = [
  "WISHLIST",
  "APPLIED",
  "ASSESSMENT",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const;
