import AppError from "../../errors/app-error";
import { createHash, randomBytes } from "node:crypto";
import { EMAIL_VERIFICATION_DURATION_MS } from "../../config/env.config";
import AuthRepository from "../auth/auth.repository";
import { uploadProfilePicture } from "../cloudinary/cloudinary.service";
import ProfileRepository from "./profile.repository";
import { UserRole } from "../../generated/prisma";
import AuthService from "../auth/auth.service";

const ProfileService = {
  async editProfile(
    userId: string,
    email: string,
    role: UserRole,
    name?: string,
    profilePicture?: Express.Multer.File,
    newEmail?: string,
  ) {
    if (name === undefined && !profilePicture && newEmail === undefined) {
      throw new AppError("Provide a name, email, or profile picture to update!", 400);
    }

    const normalizedEmail =
      newEmail !== undefined ? newEmail.toLowerCase() : undefined;

    if (normalizedEmail !== undefined) {
      if (normalizedEmail !== email.toLowerCase()) {
        const emailOwner =
          await ProfileRepository.findEmailOwnerExcludingId(normalizedEmail, userId);
        if (emailOwner) {
          throw new AppError("An account with this email already exists!", 409);
        }
      }
    }

    const avatarUrl = profilePicture
      ? await uploadProfilePicture(profilePicture, email, role)
      : undefined;

    const updatedUser = await ProfileRepository.updateProfile({
      where: { id: userId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      },
    });

    if (normalizedEmail !== undefined) {
      if (normalizedEmail !== email.toLowerCase()) {
        const verificationToken = randomBytes(32).toString("hex");
        await AuthRepository.replaceEmailVerification(
          userId,
          createHash("sha256").update(verificationToken).digest("hex"),
          new Date(Date.now() + Number(EMAIL_VERIFICATION_DURATION_MS)),
          normalizedEmail,
        );
        await AuthService.sendEmailChangeVerificationEmail(
          normalizedEmail,
          verificationToken,
        );
      }
    }

    return updatedUser;
  },

  async completeEmailChange(token: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const verification = await AuthRepository.findEmailVerificationByToken(tokenHash);

    if (
      !verification ||
      verification.isUsed ||
      verification.expiredAt <= new Date() ||
      !verification.pendingEmail
    ) {
      throw new AppError(
        "Email verification link is invalid, expired, or already used!",
        400,
      );
    }

    const emailOwner =
      await ProfileRepository.findEmailOwnerExcludingId(
        verification.pendingEmail,
        verification.userId,
      );
    if (emailOwner) {
      throw new AppError("An account with this email already exists!", 409);
    }

    return AuthRepository.completeEmailChange(
      verification.id,
      verification.userId,
      verification.pendingEmail,
    );
  },
  
};

export default ProfileService;
