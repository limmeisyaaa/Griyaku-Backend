import { prisma } from "../../libs/prisma.client";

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
};

export default AuthRepository;