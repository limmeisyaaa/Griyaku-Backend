import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { editProfileSchema } from "../../validators/profile.validator";
import AuthService from "../auth/auth.service";
import ProfileService from "./profile.service";

const ProfileController = {
  async editProfile(req: Request, res: Response) {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);

    const input = editProfileSchema.parse(req.body);
    const user = AuthService.requireUser(
      await ProfileService.editProfile(
        req.auth.id,
        req.auth.email,
        req.auth.role,
        input.name,
        req.file,
      ),
      "User not found!",
      404,
    );

    res.status(200).send({
      message: "Profile updated successfully!",
      data: user,
    });
  },
};

export default ProfileController;
