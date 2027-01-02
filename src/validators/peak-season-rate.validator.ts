import { PriceChangeAction, PriceChangeType } from "../generated/prisma";
import { z } from "zod";

const dateRangeSchema = z
  .strictObject({
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((input) => {
    const startDay = Date.UTC(
      input.startDate.getUTCFullYear(),
      input.startDate.getUTCMonth(),
      input.startDate.getUTCDate(),
    );
    const endDay = Date.UTC(
      input.endDate.getUTCFullYear(),
      input.endDate.getUTCMonth(),
      input.endDate.getUTCDate(),
    );
    return endDay >= startDay;
  }, {
    error: "End date must be on or after start date!",
    path: ["endDate"],
  });

const changeValueSchema = z
  .number()
  .finite()
  .min(0, "Change value cannot be negative!")
  .max(9_999_999_999.99, "Change value is too large!");

export const createPeakSeasonRateSchema = dateRangeSchema.and(
  z.strictObject({
    changeType: z.enum(PriceChangeType),
    changeValue: changeValueSchema,
    changeAction: z.enum(PriceChangeAction),
  }),
);

export const updatePeakSeasonRateSchema = z
  .strictObject({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    changeType: z.enum(PriceChangeType).optional(),
    changeValue: changeValueSchema.optional(),
    changeAction: z.enum(PriceChangeAction).optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    error: "At least one field must be provided!",
  })
  .refine((input) => {
    if (!input.startDate || !input.endDate) {
      return true;
    }

    const startDay = Date.UTC(
      input.startDate.getUTCFullYear(),
      input.startDate.getUTCMonth(),
      input.startDate.getUTCDate(),
    );
    const endDay = Date.UTC(
      input.endDate.getUTCFullYear(),
      input.endDate.getUTCMonth(),
      input.endDate.getUTCDate(),
    );
    return endDay >= startDay;
  }, {
    error: "End date must be on or after start date!",
    path: ["endDate"],
  });

export type CreatePeakSeasonRateInput = z.infer<
  typeof createPeakSeasonRateSchema
>;
export type UpdatePeakSeasonRateInput = z.infer<
  typeof updatePeakSeasonRateSchema
>;
