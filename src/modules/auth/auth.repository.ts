import { prisma } from "../../libs/prisma.client";
import { UserRole } from "../../generated/prisma";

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

const googleAuthUserSelect = {
  ...publicUserSelect,
  providerId: true,
} as const;

const signupUserSelect = {
  ...publicUserSelect,
  passwordHash: true,
} as const;

const AuthRepository = {
  findAuthCredentialsByEmailAndRole(email: string, role: UserRole) {
    return prisma.user.findUnique({
      where: { email, role },
      select: { ...publicUserSelect, passwordHash: true },
    });
  },

  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    avatarUrl?: string;
  }) {
    return prisma.user.create({
      data,
      select: { ...publicUserSelect, passwordHash: true },
    });
  },

  findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });
  },

  findForSignup(email: string) {
    return prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: signupUserSelect,
    });
  },

  createPendingSignup(email: string, role: UserRole) {
    return prisma.user.create({
      data: { email, name: email.split("@")[0], role },
      select: signupUserSelect,
    });
  },

  replacePasswordReset(userId: string, token: string, expiredAt: Date) {
    return prisma.$transaction(async (transaction) => {
      await transaction.passwordReset.updateMany({
        where: { userId, isUsed: false },
        data: { isUsed: true },
      });
      await transaction.passwordReset.create({
        data: { userId, token, expiredAt },
      });
    });
  },

  findValidPasswordResetPasswordHash(token: string) {
    return prisma.passwordReset.findUnique({
      where: { token },
      select: {
        isUsed: true,
        expiredAt: true,
        user: {
          select: {
            provider: true,
            passwordHash: true,
            isVerified: true,
          },
        },
      },
    }).then((reset) => {
      if (
        !reset ||
        reset.isUsed ||
        reset.expiredAt <= new Date() ||
        reset.user.provider !== null ||
        !reset.user.passwordHash ||
        !reset.user.isVerified
      ) {
        return null;
      }

      return reset.user.passwordHash;
    });
  },

  completePasswordReset(
    token: string,
    passwordHash: string,
    expectedCurrentPasswordHash: string,
  ) {
    return prisma
      .$transaction(async (transaction) => {
        const reset = await transaction.passwordReset.findUnique({
          where: { token },
          select: {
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
          },
        });

        if (
          !reset ||
          reset.isUsed ||
          reset.expiredAt <= new Date() ||
          reset.user.provider !== null ||
          !reset.user.passwordHash ||
          reset.user.passwordHash !== expectedCurrentPasswordHash ||
          !reset.user.isVerified
        ) {
          return null;
        }

        await transaction.user.update({
          where: {
            id: reset.userId,
            provider: null,
            passwordHash: reset.user.passwordHash,
            isVerified: true,
          },
          data: { passwordHash },
          select: { id: true },
        });

        await transaction.passwordReset.update({
          where: {
            id: reset.id,
            isUsed: false,
            expiredAt: { gt: new Date() },
          },
          data: { isUsed: true },
          select: { id: true },
        });

        await transaction.passwordReset.updateMany({
          where: {
            userId: reset.userId,
            id: { not: reset.id },
            isUsed: false,
          },
          data: { isUsed: true },
        });

        return true;
      });
  },

  updatePassword(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId, provider: null },
      data: { passwordHash },
    });
  },

  updatePendingSignupRole(id: string, role: UserRole) {
    return prisma.user.update({
      where: { id, passwordHash: null, provider: null },
      data: { role },
      select: signupUserSelect,
    });
  },

  replaceEmailVerification(userId: string, token: string, expiredAt: Date) {
    return prisma.emailVerification.create({
      data: { userId, token, expiredAt },
    });
  },

  completePendingSignup(
    token: string,
    name: string,
    passwordHash: string,
  ) {
    return prisma.$transaction(async (transaction) => {
      const verification = await transaction.emailVerification.findUnique({
        where: { token },
        select: {
          id: true,
          userId: true,
          expiredAt: true,
          isUsed: true,
        },
      });
      if (
        !verification ||
        verification.isUsed ||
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

      return transaction.user.findUnique({
        where: { id: verification.userId },
        select: signupUserSelect,
      });
    });
  },

  findForGoogleAuth(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: googleAuthUserSelect,
    });
  },

  createGoogleUser(data: {
    name: string;
    email: string;
    providerId: string;
    avatarUrl?: string;
  }) {
    return prisma.user.create({
      data: {
        ...data,
        provider: "google",
        isVerified: true,
      },
      select: googleAuthUserSelect,
    });
  },

  linkGoogleAccount(id: string, providerId: string, avatarUrl?: string) {
    return prisma.user.update({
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