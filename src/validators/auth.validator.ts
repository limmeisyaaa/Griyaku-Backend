import { z } from "zod";

export const signUpSchema = z.strictObject({
  name: z.string().min(3, "Name must be at least 3 characters long!"),
  email: z.string().email("Invalid email format!"),
  password: z.string().min(6, "Password must be at least 6 characters long!"),
});

export const credentialsSchema = z.strictObject({
  email: z.string().email("Invalid email format!"),
  password: z.string().min(1, "Password must not be empty!"),
});
