import type { Request, Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import { PASSWORD_RESET_DURATION_MS } from "../../../config/env.config";
import AppError from "../../../errors/app-error";
import { changePasswordSchema, resetPasswordSchema, signUpSchema } from "../../../validators/auth.validator";
import AuthRepository from "../auth.repository";
import AuthService from "../auth.service";

const PasswordResetController = {
  async forgotPassword(req: Request, res: Response): Promise<void> {
    const input = signUpSchema.parse(req.body);
    const user = AuthService.requireUser(
      await AuthRepository.findAuthCredentialsByEmailAndRole(input.email.toLowerCase(), input.role),
      "User not registered!",
      401,
    );

    if (!user.isVerified) {
      throw new AppError("Cannot change password. Email is not verified!", 401);
    }

    if (user?.provider) {
      throw new AppError(
        "Password reset is not available for accounts registered with a third-party provider!",
        400,
      );
    }

    if(await AuthService.checkExpiredPasswordResetToken(user.id)) {
      throw new AppError(
        "Password reset link is already sent. Please check your email or wait for the link to expire.",
        400,
      );
    }
    

    if (user) {
      const resetToken = randomBytes(32).toString("hex");
      await AuthRepository.replacePasswordReset(
        user.id,
        createHash("sha256").update(resetToken).digest("hex"),
        new Date(Date.now() + Number(PASSWORD_RESET_DURATION_MS)),
      );
      await AuthService.sendPasswordResetEmail(
        user.email,
        resetToken
      );
    }

    res.status(202).send({
      message:
        "If an account exists for that email, a password reset email has been sent.",
    });
  },

  async resetPassword(req: Request, res: Response): Promise<void> {
    const input = resetPasswordSchema.parse(req.body);
    await AuthService.completePasswordReset(input.token, input.password);

    res.status(200).send({
      message: "Password reset successful. Please sign in again.",
    });
  },

  async changePassword(req: Request, res: Response): Promise<void> {
    const input = changePasswordSchema.parse(req.body);
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    await AuthService.changePassword(
      req.auth.id,
      req.auth.email,
      req.auth.role,
      input.password,
    );

    res.status(200).send({
      message: "Password updated successfully!",
    });
  },
};

export default PasswordResetController;
