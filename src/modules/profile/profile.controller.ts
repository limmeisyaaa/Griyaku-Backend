import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { editProfileSchema } from "../../validators/profile.validator";
import AuthService from "../auth/auth.service";
import ProfileService from "./profile.service";
import { verifyEmailChangeSchema } from "../../validators/profile.validator";

const ProfileController = {
  async editProfile(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);

    const input = editProfileSchema.parse(req.body);
    const user = AuthService.requireUser(
      await ProfileService.editProfile(
        req.auth.id,
        req.auth.email,
        req.auth.role,
        input.name,
        req.file,
        input.email,
      ),
      "User not found!",
      404,
    );

    res.status(200).send({
      message: input.email && input.email.toLowerCase() !== req.auth.email.toLowerCase()
        ? "Profile updated. Verification email sent to the new email address."
        : "Profile updated successfully!",
      data: user,
    });
  },

  async verifyEmailChange(req: Request, res: Response): Promise<void> {
    const input = verifyEmailChangeSchema.parse({ token: req.query.token });
    const user = AuthService.requireUser(
      await ProfileService.completeEmailChange(input.token),
      "Email verification link is invalid, expired, or already used!",
      400,
    );

    res.status(200).send({
      message: "Email updated and verified successfully!",
      data: user,
    });
  },
};

export default ProfileController;
