import { Prisma, UserRole } from "../../generated/prisma";
import type { User } from "../../generated/prisma";
import { prisma } from "../../libs/prisma.client";
import {
  authCredentialsSelect,
  googleAuthUserSelect,
  passwordResetSelect,
  signupUserSelect,
  type AuthCredentials,
  type GoogleAuthUser,
  type PasswordResetForCompletion,
  type SignupUser,
} from "./auth.repository.types";

export type SafeUser = Omit<User, "passwordHash">;

const AuthRepository = {
  findAuthCredentialsByEmailAndRole: async (
    email: string,
    role: UserRole,
  ): Promise<AuthCredentials | null> => {
    return await prisma.user.findUnique({
      where: { email, role },
      select: authCredentialsSelect,
    });
  },

  create: async (data: Prisma.UserCreateInput): Promise<SafeUser> => {
    return await prisma.user.create({ data });
  },

  findById: async (id: string): Promise<SafeUser | null> => {
    return await prisma.user.findUnique({
      where: { id }
    });
  },

  findForSignup: async (email: string): Promise<SignupUser | null> => {
    return await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: signupUserSelect,
    });
  },

  createPendingSignup: async (
    email: string,
    role: UserRole,
  ): Promise<SignupUser> => {
    return await prisma.user.create({
      data: { email, name: email.split("@")[0], role },
      select: signupUserSelect,
    });
  },

  replacePasswordReset: async (
    userId: string,
    token: string,
    expiredAt: Date,
  ): Promise<void> => {
    return await prisma.$transaction(async (transaction) => {
      await transaction.passwordReset.updateMany({
        where: { userId, isUsed: false },
        data: { isUsed: true },
      });
      await transaction.passwordReset.create({
        data: { userId, token, expiredAt },
      });
    });
  },

  findPasswordResetByToken: async (
    token: string,
  ): Promise<PasswordResetForCompletion | null> => {
    return await prisma.passwordReset.findUnique({
      where: { token },
      select: passwordResetSelect,
    });
  },

  completePasswordReset: async (
    resetId: string,
    userId: string,
    passwordHash: string,
    expectedCurrentPasswordHash: string,
  ): Promise<void> => {
    return await prisma.$transaction(async (transaction) => {
      await transaction.user.update({
        where: {
          id: userId,
          provider: null,
          passwordHash: expectedCurrentPasswordHash,
          isVerified: true,
        },
        data: { passwordHash },
        select: { id: true },
      });

      await transaction.passwordReset.update({
        where: {
          id: resetId,
          isUsed: false,
          expiredAt: { gt: new Date() },
        },
        data: { isUsed: true },
        select: { id: true },
      });

      await transaction.passwordReset.updateMany({
        where: {
          userId,
          id: { not: resetId },
          isUsed: false,
        },
        data: { isUsed: true },
      });
    });
  },

  updatePassword: async (
    userId: string,
    passwordHash: string,
  ): Promise<SafeUser> => {
    return await prisma.user.update({
      where: { id: userId, provider: null },
      data: { passwordHash },
      omit: { passwordHash: true },
    });
  },

  updatePendingSignupRole: async (
    id: string,
    role: UserRole,
  ): Promise<SignupUser> => {
    return await prisma.user.update({
      where: { id, passwordHash: null, provider: null },
      data: { role },
      select: signupUserSelect,
    });
  },

  replaceEmailVerification: async (
    userId: string,
    token: string,
    expiredAt: Date,
    pendingEmail?: string,
  ): Promise<Prisma.EmailVerificationGetPayload<{}>> => {
    return await prisma.$transaction(async (transaction) => {
      await transaction.emailVerification.updateMany({
        where: { userId, isUsed: false },
        data: { isUsed: true },
      });

      return transaction.emailVerification.create({
        data: { userId, token, expiredAt, pendingEmail },
      });
    });
  },

  findEmailVerificationByToken: async (token: string) => {
    return prisma.emailVerification.findUnique({
      where: { token },
      select: {
        id: true,
        userId: true,
        pendingEmail: true,
        expiredAt: true,
        isUsed: true,
      },
    });
  },

  completeEmailChange: async (
    verificationId: string,
    userId: string,
    pendingEmail: string,
  ): Promise<SafeUser | null> => {
    return prisma.$transaction(async (transaction) => {
      const verification = await transaction.emailVerification.findFirst({
        where: {
          id: verificationId,
          userId,
          pendingEmail,
          isUsed: false,
          expiredAt: { gt: new Date() },
        },
        select: { id: true },
      });
      if (!verification) return null;

      await transaction.user.update({
        where: { id: userId },
        data: { email: pendingEmail, isVerified: true },
        omit: { passwordHash: true },
      });

      await transaction.emailVerification.updateMany({
        where: { userId, isUsed: false },
        data: { isUsed: true },
      });

      return transaction.user.findUnique({
        where: { id: userId },
        omit: { passwordHash: true },
      });
    });
  },

  findLastExpiredPasswordReset: async (
    id: string,
  ): Promise<Prisma.PasswordResetGetPayload<{}> | null> => {
    return await prisma.passwordReset.findFirst({
      where: { userId: id, isUsed: false },
      orderBy: { expiredAt: "desc" },
    });
  },

  completePendingSignup: async (
    token: string,
    name: string,
    passwordHash: string,
  ): Promise<SignupUser | null> => {
    return await prisma.$transaction(async (transaction) => {
      const verification = await transaction.emailVerification.findUnique({
        where: { token },
        select: {
          id: true,
          userId: true,
          pendingEmail: true,
          expiredAt: true,
          isUsed: true,
        },
      });

      if (
        !verification ||
        verification.isUsed ||
        verification.pendingEmail !== null ||
        verification.expiredAt <= new Date()
      ) {
        return null;
      }

      await transaction.user.update({
        where: {
          id: verification.userId,
          passwordHash: null,
          provider: null,
        },
        data: {
          name,
          passwordHash,
          isVerified: true,
        },
        select: { id: true },
      });

      await transaction.emailVerification.updateMany({
        where: { userId: verification.userId, isUsed: false },
        data: { isUsed: true },
      });

      return await transaction.user.findUnique({
        where: { id: verification.userId },
        select: signupUserSelect,
      });
    });
  },

  findForGoogleAuth: async (email: string): Promise<GoogleAuthUser | null> => {
    return await prisma.user.findUnique({
      where: { email },
      select: googleAuthUserSelect,
    });
  },

  createGoogleUser: async (data: {
    name: string;
    email: string;
    providerId: string;
    avatarUrl?: string;
  }): Promise<GoogleAuthUser> => {
    return await prisma.user.create({
      data: {
        ...data,
        provider: "google",
        isVerified: true,
      },
      select: googleAuthUserSelect,
    });
  },

  linkGoogleAccount: async (
    id: string,
    providerId: string,
    avatarUrl?: string,
  ): Promise<GoogleAuthUser> => {
    return await prisma.user.update({
      where: { id },
      data: {
        provider: "google",
        providerId,
        isVerified: true,
        ...(avatarUrl ? { avatarUrl } : {}),
      },
      select: googleAuthUserSelect,
    });
  },
};

export default AuthRepository;
