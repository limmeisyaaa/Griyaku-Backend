import { z } from "zod";

const dateRangeSchema = z
  .strictObject({
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((input) => input.endDate > input.startDate, {
    error: "End date must be after start date!",
    path: ["endDate"],
  });

export const createRoomUnavailabilitySchema = dateRangeSchema.extend({
  reason: z.string().trim().max(255).nullable().optional(),
});

export const updateRoomUnavailabilitySchema = z
  .strictObject({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    reason: z.string().trim().max(255).nullable().optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    error: "At least one field must be provided!",
  })
  .refine(
    (input) =>
      input.startDate === undefined ||
      input.endDate === undefined ||
      input.endDate > input.startDate,
    {
      error: "End date must be after start date!",
      path: ["endDate"],
    },
  );

export type CreateRoomUnavailabilityInput = z.infer<
  typeof createRoomUnavailabilitySchema
>;
export type UpdateRoomUnavailabilityInput = z.infer<
  typeof updateRoomUnavailabilitySchema
>;
