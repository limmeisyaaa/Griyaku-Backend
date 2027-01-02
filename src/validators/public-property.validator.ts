import { z } from "zod";

export const publicPropertySearchSchema = z
  .object({
    searchValue: z.string().trim().default(""),
    startDate: z.coerce.date().refine(
      (date) => date.getTime() >= new Date().setHours(0, 0, 0, 0),
      { error: "Check-in date cannot be in the past!" },
    ),
    endDate: z.coerce.date(),
    guests: z.coerce.number().int().min(1),
  })
  .refine((input) => input.endDate > input.startDate, {
    error: "Check-out date must be after check-in date!",
    path: ["endDate"],
  });

export type PublicPropertySearchInput = z.infer<
  typeof publicPropertySearchSchema
>;

export type PublicPropertyAvailabilityInput = Pick<
  PublicPropertySearchInput,
  "startDate" | "endDate" | "guests"
>;
