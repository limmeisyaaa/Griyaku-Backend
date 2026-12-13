import { Prisma } from "../../generated/prisma";

const publicUserSelect = {
  id: true,
  role: true,
  name: true,
  email: true,
  avatarUrl: true,
  isVerified: true,
  provider: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const authCredentialsSelect = {
  ...publicUserSelect,
  passwordHash: true,
} as const;

export const googleAuthUserSelect = {
  ...publicUserSelect,
  providerId: true,
} as const;

export const signupUserSelect = {
  ...publicUserSelect,
  passwordHash: true,
} as const;

export const passwordResetSelect = {
  id: true,
  userId: true,
  expiredAt: true,
  isUsed: true,
  user: {
    select: {
      provider: true,
      passwordHash: true,
      isVerified: true,
    },
  },
} as const;

export type AuthCredentials = Prisma.UserGetPayload<{
  select: typeof authCredentialsSelect;
}>;

export type GoogleAuthUser = Prisma.UserGetPayload<{
  select: typeof googleAuthUserSelect;
}>;

export type SignupUser = Prisma.UserGetPayload<{
  select: typeof signupUserSelect;
}>;

export type PasswordResetForCompletion = Prisma.PasswordResetGetPayload<{
  select: typeof passwordResetSelect;
}>;
