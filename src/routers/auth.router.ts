import { Router } from "express";
import AuthController from "../modules/auth/controller/auth.controller";
import { verifyAccessToken } from "../middlewares/auth.middleware";
import PasswordResetController from "../modules/auth/controller/password-reset.controller";
import SignUpController from "../modules/auth/controller/sign-up.controller";
import GoogleAuthController from "../modules/auth/controller/google-auth.controller";

const authRouter = Router();

// Sign up and sign in
authRouter.post("/sign-up", SignUpController.signUp);
authRouter.post("/sign-up/complete", SignUpController.completeSignUp);
authRouter.post("/forgot-password", PasswordResetController.forgotPassword);
authRouter.post("/reset-password", PasswordResetController.resetPassword);
authRouter.post("/sign-in", AuthController.signIn);
authRouter.post("/google", GoogleAuthController.handleGoogleAuth);

// Verify refresh token
authRouter.post("/refresh", AuthController.refreshToken);

// All routes below require an access token.
authRouter.post("/sign-out", verifyAccessToken, AuthController.signOut);
authRouter.get("/credential", verifyAccessToken, AuthController.getAuthCredential);
authRouter.post("/change-password", verifyAccessToken, PasswordResetController.changePassword);

export default authRouter;