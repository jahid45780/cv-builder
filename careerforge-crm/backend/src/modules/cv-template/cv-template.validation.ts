import { z } from "zod";
import { paginationQuerySchema } from "../../utils/validation";

export const listTemplatesQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().min(1).max(60).optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const templateIdentifierParamSchema = z.object({
  idOrKey: z.string().trim().min(1).max(80),
});
