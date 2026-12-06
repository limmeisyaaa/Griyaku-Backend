import { Router } from "express";
import AuthController from "../modules/auth/auth.controller";
import { verifyAccessToken } from "../middlewares/auth.middleware";

const authRouter = Router();

// Sign up and sign in
authRouter.post("/sign-up", AuthController.signUp);
authRouter.post("/verify-email", AuthController.verifyEmail);
authRouter.post("/sign-up/complete", AuthController.completeSignUp);
authRouter.post("/sign-in", AuthController.signIn);
authRouter.post("/google", AuthController.handleGoogleAuth);

// Verify refresh token
authRouter.post("/refresh", AuthController.refreshToken);

// All routes below require an access token.
authRouter.post("/sign-out", verifyAccessToken, AuthController.signOut);
authRouter.get("/credential", verifyAccessToken, AuthController.getAuthCredential);

export default authRouter;