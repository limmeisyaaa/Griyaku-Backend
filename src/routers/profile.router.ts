import { Router } from "express";
import { verifyAccessToken } from "../middlewares/auth.middleware";
import { imageProfileUploader } from "../middlewares/uploader.middleware";
import ProfileController from "../modules/profile/profile.controller";

const profileRouter = Router();

profileRouter.patch(
  "/edit-data",
  verifyAccessToken,
  imageProfileUploader().single("profilePicture"),
  ProfileController.editProfile,
);

profileRouter.get(
  "/email-change/verify", 
  ProfileController.verifyEmailChange);

export default profileRouter;
