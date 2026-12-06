import type { Request, Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import cookieConfig from "../../config/cookie.config";
import {
  ACCESS_SECRET,
  GOOGLE_AUTH_CLIENT_ID,
  REFRESH_SECRET,
} from "../../config/env.config";
import AppError from "../../errors/app-error";
import { AuthPayload } from "../../interfaces/auth-payload.interface";
import AuthRepository from "./auth.repository";
import AuthService from "./auth.service";
import {
  completeSignUpSchema,
  credentialsSchema,
  googleAuthSchema,
  signUpSchema,
  verifyEmailSchema,
} from "../../validators/auth.validator";

const googleClient = new OAuth2Client(GOOGLE_AUTH_CLIENT_ID);
const EMAIL_VERIFICATION_DURATION_MS = 60 * 60 * 1000;
const SIGN_UP_COMPLETION_TOKEN_EXPIRY = "15m";
const SIGN_UP_COMPLETION_SECRET = createHash("sha256")
  .update(`signup-completion:${ACCESS_SECRET}:${REFRESH_SECRET}`)
  .digest("hex");

const AuthController = {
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
        ? await AuthRepository.updatePendingSignupRole(existingUser.id, input.role)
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
      new Date(Date.now() + EMAIL_VERIFICATION_DURATION_MS),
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

  async verifyEmail(req: Request, res: Response) {
    const input = verifyEmailSchema.parse(req.body);
    const tokenHash = createHash("sha256").update(input.token).digest("hex");
    const user = AuthService.requireUser(
      await AuthRepository.consumeEmailVerification(tokenHash),
      "Email verification link is invalid or expired!",
      400,
    );

    if (user.passwordHash) {
      const payload = { id: user.id, email: user.email, role: user.role };
      const { accessToken, refreshToken } = AuthService.createSessionTokens(payload);
      const { passwordHash: _passwordHash, ...safeUser } = user;

      res.cookie("refresh-token", refreshToken, cookieConfig).send({
        message: "Email verified successfully!",
        data: { token: accessToken, user: safeUser },
      });
      return;
    }

    const completionToken = AuthService.generateToken(
      {
        id: user.id,
        email: user.email,
        purpose: "complete-sign-up",
      },
      SIGN_UP_COMPLETION_SECRET,
      SIGN_UP_COMPLETION_TOKEN_EXPIRY,
    );

    res.send({
      message: "Email verified. Complete your sign up.",
      data: { completionToken, email: user.email },
    });
  },

  async completeSignUp(req: Request, res: Response) {
    const input = completeSignUpSchema.parse(req.body);
    let tokenPayload;
    try {
      tokenPayload = AuthService.verifyToken(
        input.completionToken,
        SIGN_UP_COMPLETION_SECRET,
      );
    } catch {
      throw new AppError("Sign up completion token is invalid or expired!", 401);
    }

    if (
      typeof tokenPayload === "string" ||
      tokenPayload.purpose !== "complete-sign-up" ||
      typeof tokenPayload.id !== "string" ||
      typeof tokenPayload.email !== "string"
    ) {
      throw new AppError("Sign up completion token is invalid or expired!", 401);
    }

    const passwordHash = await AuthService.hashPassword(input.password);
    const user = AuthService.requireUser(
      await AuthRepository.completePendingSignup(
        tokenPayload.id,
        tokenPayload.email,
        input.name,
        passwordHash,
      ),
      "This sign up has already been completed!",
      409,
    );

    const payload = { id: user.id, email: user.email, role: user.role };
    const { accessToken, refreshToken } = AuthService.createSessionTokens(payload);
    const { passwordHash: _passwordHash, ...safeUser } = user;

    res.cookie("refresh-token", refreshToken, cookieConfig).send({
      message: "Sign up success!",
      data: { token: accessToken, user: safeUser },
    });
  },

  async signIn(req: Request, res: Response) {
    const input = credentialsSchema.parse(req.body);
    const user = AuthService.requireUser(
      await AuthRepository.findAuthCredentialsByEmail(input.email),
      "Invalid email or password!",
      401,
    );
    if (
      !user.passwordHash ||
      !(await AuthService.comparePassword(input.password, user.passwordHash))
    ) {
      throw new AppError("Invalid email or password!", 401);
    }

    const payload = { id: user.id, email: user.email, role: user.role };
    const { accessToken, refreshToken } = AuthService.createSessionTokens(payload);
    const { passwordHash: _passwordHash, ...safeUser } = user;

    res.cookie("refresh-token", refreshToken, cookieConfig).send({
      message: "Sign in success!",
      data: { token: accessToken, user: safeUser },
    });
  },

  async handleGoogleAuth(req: Request, res: Response) {
    const input = googleAuthSchema.parse(req.body);
    const idToken = input.credential;
    if (typeof idToken !== "string" || !idToken.trim()) {
      throw new AppError("Google ID token is required!", 400);
    }
    if (!GOOGLE_AUTH_CLIENT_ID) {
      throw new AppError("Google authentication is not configured!", 500);
    }

    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken,
        audience: GOOGLE_AUTH_CLIENT_ID,
      });
    } catch {
      throw new AppError("Google credential verification failed!", 401);
    }

    const payload = ticket.getPayload();
    if (!payload || payload.email_verified !== true || !payload.sub || !payload.email ) {
      throw new AppError("Google account email is not verified!", 401);
    }

    const email = payload.email.toLowerCase();
    let user = await AuthRepository.findForGoogleAuth(email);

    if (!user) {
      user = await AuthRepository.createGoogleUser({
        email,
        name: payload.name?.trim() || email.split("@")[0],
        providerId: payload.sub,
        ...(payload.picture ? { avatarUrl: payload.picture } : {}),
      });
    } else {
      if ((user.provider && user.provider !== "google") || (user.providerId && user.providerId !== payload.sub)) {
        throw new AppError("This email is linked to another sign-in method!", 409);
      }

      if (user.provider !== "google" || user.providerId !== payload.sub) {
        user = await AuthRepository.linkGoogleAccount(
          user.id,
          payload.sub,
          payload.picture,
        );
      }
    }

    const { accessToken, refreshToken } = AuthService.createSessionTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });
    const { providerId: _providerId, ...safeUser } = user;

    res.cookie("refresh-token", refreshToken, cookieConfig).send({
      message: "Sign in success!",
      data: { token: accessToken, user: safeUser },
    });
  },

  async signOut(req: Request, res: Response) {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);

    res.clearCookie("refresh-token", cookieConfig).send({
      message: "Sign out success!",
      data: null,
    });
  },

  async refreshToken(req: Request, res: Response) {
    const existingRefreshToken = req.cookies["refresh-token"];
    if (!existingRefreshToken) {
      throw new AppError("Refresh token not found!", 401);
    }

    const decoded = AuthService.verifyToken(
      existingRefreshToken,
      REFRESH_SECRET,
    ) as AuthPayload;
    if (!decoded) throw new AppError("Refresh token invalid!", 401);

    const { iat, exp, ...payload } = decoded;
    const { accessToken, refreshToken } =
      AuthService.createSessionTokens(payload);

    res.cookie("refresh-token", refreshToken, cookieConfig).send({
      message: "Sign in success!",
      data: { token: accessToken },
    });
  },

  async getAuthCredential(req: Request, res: Response) {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);

    const user = AuthService.requireUser(
      await AuthRepository.findById(req.auth.id),
      "User not found!",
      404,
    );

    res.send({
      message: "Auth credentials retrieved successfully!",
      data: user,
    });
  },
};

export default AuthController;
