import { prisma } from "../../libs/prisma.client";
import { Prisma, User } from "../../generated/prisma";

export type SafeUser = Omit<User, "passwordHash">;

const ProfileRepository = {
  updateProfile: async (args: Prisma.UserUpdateArgs): Promise<SafeUser | null> => {
    return prisma.user.update({
        ...args,
        omit: { passwordHash: true },
    });
  },

  findEmailOwnerExcludingId: async (email: string, userId: string) => {
    return prisma.user.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
        id: { not: userId },
      },
      select: { id: true },
    });
  },
};

export default ProfileRepository;
