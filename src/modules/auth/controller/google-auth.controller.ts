import type { Request, Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import cookieConfig from "../../../config/cookie.config";
import {
  GOOGLE_AUTH_CLIENT_ID,
} from "../../../config/env.config";
import AppError from "../../../errors/app-error";
import AuthRepository from "../auth.repository";
import AuthService from "../auth.service";
import {
  googleAuthSchema,
} from "../../../validators/auth.validator";

const googleClient = new OAuth2Client(GOOGLE_AUTH_CLIENT_ID);

const GoogleAuthController = {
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
};

export default GoogleAuthController;
