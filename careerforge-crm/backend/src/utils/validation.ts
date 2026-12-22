import { z } from "zod";

export const uuidParamSchema = z.object({
  id: z.string().uuid("Identifier must be a valid UUID"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .max(1500)
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "http:" || protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must use http:// or https://" }
  );

export const isoDateSchema = z.coerce.date();
