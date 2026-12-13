import { prisma } from "../../libs/prisma.client";
import { Prisma } from "../../generated/prisma";

const profileUserSelect = {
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

const ProfileRepository = {
  async updateProfile(
    userId: string,
    data: { name?: string; avatarUrl?: string },
  ) {
    try {
      return await prisma.user.update({
        where: { id: userId },
        data,
        select: profileUserSelect,
      });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        return null;
      }

      throw error;
    }
  },
};

export default ProfileRepository;
