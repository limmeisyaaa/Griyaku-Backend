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
  findAuthCredentialsByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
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

  async updatePendingSignupRole(id: string, role: UserRole) {
    const result = await prisma.user.updateMany({
      where: { id, passwordHash: null, provider: null },
      data: { role },
    });
    if (result.count !== 1) return null;

    return prisma.user.findUnique({
      where: { id },
      select: signupUserSelect,
    });
  },

  replaceEmailVerification(userId: string, token: string, expiredAt: Date) {
    return prisma.$transaction(async (transaction) => {
      await transaction.emailVerification.updateMany({
        where: { userId, isUsed: false },
        data: { isUsed: true },
      });
      await transaction.emailVerification.create({
        data: { userId, token, expiredAt },
      });
    });
  },

  consumeEmailVerification(token: string) {
    return prisma.$transaction(async (transaction) => {
      const verification = await transaction.emailVerification.findUnique({
        where: { token },
        select: { id: true, userId: true, expiredAt: true, isUsed: true },
      });
      if (
        !verification ||
        verification.isUsed ||
        verification.expiredAt <= new Date()
      ) {
        return null;
      }

      const consumed = await transaction.emailVerification.updateMany({
        where: {
          id: verification.id,
          isUsed: false,
          expiredAt: { gt: new Date() },
        },
        data: { isUsed: true },
      });
      if (consumed.count !== 1) return null;

      return transaction.user.update({
        where: { id: verification.userId },
        data: { isVerified: true },
        select: signupUserSelect,
      });
    });
  },

  async completePendingSignup(
    id: string,
    email: string,
    name: string,
    passwordHash: string,
  ) {
    const updated = await prisma.user.updateMany({
      where: { id, email, isVerified: true, passwordHash: null },
      data: { name, passwordHash },
    });
    if (updated.count !== 1) return null;

    return prisma.user.findUnique({
      where: { id },
      select: signupUserSelect,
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