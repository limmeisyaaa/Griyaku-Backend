import type { Request, Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import { PASSWORD_RESET_DURATION_MS } from "../../../config/env.config";
import AppError from "../../../errors/app-error";
import { changePasswordSchema, resetPasswordSchema, signUpSchema } from "../../../validators/auth.validator";
import AuthRepository from "../auth.repository";
import AuthService from "../auth.service";
import catchRecordNotFound from "../../../errors/prisma-error.helper";

const PasswordResetController = {
    async forgotPassword(req: Request, res: Response) {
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

  async resetPassword(req: Request, res: Response) {
    const input = resetPasswordSchema.parse(req.body);
    const tokenHash = createHash("sha256").update(input.token).digest("hex");
    const currentPasswordHash = AuthService.requireUser(
      await AuthRepository.findValidPasswordResetPasswordHash(tokenHash),
      "Password reset link is invalid, expired, or already used!",
      400,
    );

    if (await AuthService.comparePassword(input.password, currentPasswordHash)) {
      throw new AppError(
        "New password must be different from your current password!",
        400,
      );
    }

    const passwordHash = await AuthService.hashPassword(input.password);
    AuthService.requireUser(
      await catchRecordNotFound(
        AuthRepository.completePasswordReset(
          tokenHash,
          passwordHash,
          currentPasswordHash,
        ),
      ),
      "Password reset link is invalid, expired, or already used!",
      400,
    );

    res.status(200).send({
      message: "Password reset successful. Please sign in again.",
    });
  },

  async changePassword(req: Request, res: Response) {
    const input = changePasswordSchema.parse(req.body);
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const currentPasswordHash = AuthService.requireUser(
      await AuthRepository.findAuthCredentialsByEmailAndRole(req.auth.email, req.auth.role),
      "User not found!",
      404,
    );

    if (await AuthService.comparePassword(input.password, currentPasswordHash.passwordHash ? currentPasswordHash.passwordHash : "")) {
      throw new AppError(
        "New password must be different from your current password!",
        400,
      );
    }

    const passwordHash = await AuthService.hashPassword(input.password);
    AuthService.requireUser(
      await catchRecordNotFound(
        AuthRepository.updatePassword(
          req.auth.id,
          passwordHash,
        ),
      ),
      "Failed to update password!",
      500,
    );

    res.status(200).send({
      message: "Password updated successfully!",
    });
  },
};

export default PasswordResetController;
