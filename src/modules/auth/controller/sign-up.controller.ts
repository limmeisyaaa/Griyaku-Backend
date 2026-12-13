import type { Request, Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import {
  EMAIL_VERIFICATION_DURATION_MS,
} from "../../../config/env.config";
import AppError from "../../../errors/app-error";
import AuthRepository from "../auth.repository";
import AuthService from "../auth.service";
import catchRecordNotFound from "../../../errors/prisma-error.helper";
import {
  completeSignUpSchema,
  signUpSchema
} from "../../../validators/auth.validator";

const SignUpController = {
  async signUp(req: Request, res: Response) {
    const input = signUpSchema.parse(req.body);
    const email = input.email.toLowerCase();
    const existingUser = await AuthRepository.findForSignup(email);
    if (
      existingUser?.provider ||
      (existingUser?.isVerified && existingUser.passwordHash)
    ) {
      throw new AppError("An account with this email already exists!", 409);
    }

    const user = AuthService.requireUser(
      existingUser
        ? await catchRecordNotFound(
            AuthRepository.updatePendingSignupRole(existingUser.id, input.role),
          )
        : await AuthRepository.createPendingSignup(email, input.role),
      "This email is already linked to an account!",
      409,
    );

    const verificationToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    await AuthRepository.replaceEmailVerification(
      user.id,
      tokenHash,
      new Date(Date.now() + parseInt(EMAIL_VERIFICATION_DURATION_MS)),
    );

    await AuthService.sendVerificationEmail(
      user.email,
      verificationToken,
      input.role,
    );

    res.status(202).send({
      message: "Verification email sent. Please check your inbox.",
      data: { email: user.email },
    });
  },

  async completeSignUp(req: Request, res: Response) {
    const input = completeSignUpSchema.parse(req.body);
    const passwordHash = await AuthService.hashPassword(input.password);
    AuthService.requireUser(
      await catchRecordNotFound(
        AuthRepository.completePendingSignup(
          createHash("sha256").update(input.token).digest("hex"),
          input.name,
          passwordHash,
        ),
      ),
      "Email verification link is invalid, expired, or already used!",
      400,
    );

    res.status(200).send({
      message: "Sign-up verification successful. Please sign in.",
    });
  },
};

export default SignUpController;
