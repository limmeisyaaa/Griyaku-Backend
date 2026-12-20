import AppError from "../../errors/app-error";
import { uploadProfilePicture } from "../cloudinary/cloudinary.service";
import ProfileRepository from "./profile.repository";
import { UserRole } from "../../generated/prisma";

const ProfileService = {
  async editProfile(
    userId: string,
    email: string,
    role: UserRole,
    name?: string,
    profilePicture?: Express.Multer.File,
  ) {
    if (name === undefined && !profilePicture) {
      throw new AppError("Provide a name or profile picture to update!", 400);
    }

    const avatarUrl = profilePicture
      ? await uploadProfilePicture(profilePicture, email, role)
      : undefined;

    return ProfileRepository.updateProfile({
      where: { id: userId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      },
    });
  },
};

export default ProfileService;
