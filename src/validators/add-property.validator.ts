import { z } from "zod";
import { UserRole } from "../generated/prisma";

export const addPropertySchema = z.strictObject({
  email: z.string().email("Invalid email format!"),
  role: z.enum([UserRole.USER, UserRole.TENANT], {
    error: "Role must be either 'USER' or 'TENANT'!",
  }),
});