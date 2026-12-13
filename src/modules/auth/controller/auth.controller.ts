import type { Request, Response } from "express";
import cookieConfig from "../../../config/cookie.config";
import {
  REFRESH_SECRET,
} from "../../../config/env.config";
import AppError from "../../../errors/app-error";
import { AuthPayload } from "../../../interfaces/auth-payload.interface";
import AuthRepository from "../auth.repository";
import AuthService from "../auth.service";
import {
  credentialsSchema,
} from "../../../validators/auth.validator";

const AuthController = {
  async signIn(req: Request, res: Response) {
    const input = credentialsSchema.parse(req.body);
    const user = AuthService.requireUser(
      await AuthRepository.findAuthCredentialsByEmailAndRole(input.email, input.role),
      "User not registered!",
      401,
    );

    if(user.provider) {
      throw new AppError(
        "Sign in is not available for accounts registered with a third-party provider!",
        400,
      );
    }

    if (!user.isVerified) {
      throw new AppError("Email is not verified!", 401);
    }

    if (!(await AuthService.comparePassword(input.password, user.passwordHash ? user.passwordHash : ""))) {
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
