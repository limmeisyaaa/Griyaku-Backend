import { z } from "zod";
import { UserRole } from "../generated/prisma";

export const signUpSchema = z.strictObject({
  email: z.string().email("Invalid email format!"),
  role: z.enum([UserRole.USER, UserRole.TENANT], {
    error: "Role must be either 'USER' or 'TENANT'!",
  }),
});

export const credentialsSchema = z.strictObject({
  email: z.string().email("Invalid email format!"),
  password: z.string().min(1, "Password must not be empty!"),
});

export const verifyEmailSchema = z.strictObject({
  token: z.string().min(1, "Verification token must not be empty!"),
});

export const completeSignUpSchema = z.strictObject({
  completionToken: z.string().min(1, "Completion token must not be empty!"),
  name: z.string().min(3, "Name must be at least 3 characters long!"),
  password: z.string().min(6, "Password must be at least 6 characters long!"),
});

export const googleAuthSchema = z.strictObject({
  credential: z.string().min(1, "Credential must not be empty!"),
  "client_id": z.string().min(1, "Client ID must not be empty!"),
  clientId: z.string().min(1, "Client ID must not be empty!"),
  select_by: z.string().optional()
})