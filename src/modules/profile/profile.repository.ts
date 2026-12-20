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
};

export default ProfileRepository;
