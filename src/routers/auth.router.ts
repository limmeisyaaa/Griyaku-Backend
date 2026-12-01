import { Router } from "express";
import AuthController from "../modules/auth/auth.controller";
import { verifyAccessToken } from "../middlewares/auth.middleware";
import { imageUploader } from "../middlewares/uploader.middleware";

const authRouter = Router();

// Sign up and sign in
authRouter.post("/sign-up", imageUploader().single("profilePicture"), AuthController.signUp);
authRouter.post("/sign-in", AuthController.signIn);

// Verify refresh token
authRouter.post("/refresh", AuthController.refreshToken);

// All routes below require an access token.
authRouter.post("/sign-out", verifyAccessToken, AuthController.signOut);
authRouter.get("/credential", verifyAccessToken, AuthController.getAuthCredential);

export default authRouter;