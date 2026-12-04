import { z } from "zod";

/** Validation rules for forms. The message strings are i18n error keys, not display text. */

const text = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong");
export const assetSchema = z.object({
  tag: z
    .string()
    .trim()
    .min(1, "required")
    .max(30, "tooLong")
    .regex(/^[A-Za-z0-9-]+$/, "tagFormat"),
  name: text(80),
  categoryId: z.string().min(1, "choose"),
  brand: text(40),
  model: text(60),
  serialNumber: text(40),
  departmentId: z.string().min(1, "choose"),
  locationId: z.string().min(1, "choose"),
  assignedUserId: z.string(),
  status: z.enum(["in_use", "in_stock", "in_repair", "retired"]),
});
export type AssetFormValues = z.infer<typeof assetSchema>;

export const ticketSchema = z.object({
  subject: z.string().trim().min(5, "subjectMin").max(120, "subjectMax"),
  description: z.string().trim().min(10, "descriptionMin").max(2000, "descriptionMax"),
  categoryId: z.string().min(1, "choose"),
  priority: z.enum(["low", "medium", "high", "critical"]),
  requesterId: z.string().min(1, "choose"),
  departmentId: z.string().min(1, "choose"),
  locationId: z.string().min(1, "choose"),
  assetId: z.string(),
});
export type TicketFormValues = z.infer<typeof ticketSchema>;
