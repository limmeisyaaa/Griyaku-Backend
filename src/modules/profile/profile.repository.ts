import { prisma } from "../../libs/prisma.client";
import catchRecordNotFound from "../../errors/prisma-error.helper";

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
  updateProfile(
    userId: string,
    data: { name?: string; avatarUrl?: string },
  ) {
    return catchRecordNotFound(
      prisma.user.update({
        where: { id: userId },
        data,
        select: profileUserSelect,
      }),
    );
  },
};

export default ProfileRepository;
