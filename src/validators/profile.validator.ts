import { z } from "zod";

export const editProfileSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(3, "Name must be at least 3 characters long!")
    .max(255, "Name must be at most 255 characters long!")
    .optional(),
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address!")
    .optional()
});

export const verifyEmailChangeSchema = z.strictObject({
  token: z.string().trim().min(1, "Verification token must not be empty!"),
});
