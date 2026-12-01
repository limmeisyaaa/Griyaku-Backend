import type { Request, Response } from "express";
import cookieConfig from "../../config/cookie.config";
import {
  ACCESS_EXPIRES_IN,
  ACCESS_SECRET,
  REFRESH_EXPIRES_IN,
  REFRESH_SECRET,
} from "../../config/env.config";
import AppError from "../../errors/app-error";
import { AuthPayload } from "../../interfaces/auth-payload.interface";
import { uploadProfilePicture } from "../cloudinary/cloudinary.service";
import AuthRepository from "./auth.repository";
import AuthService from "./auth.service";
import { credentialsSchema, signUpSchema } from "../../validators/auth.validator";

const AuthController = {
  async signUp(req: Request, res: Response) {
    const input = signUpSchema.parse(req.body);
    if (await AuthRepository.findAuthCredentialsByEmail(input.email)) {
      throw new AppError("An account with this email already exists!", 409);
    }

    const avatarUrl = req.file
      ? await uploadProfilePicture(req.file, input.email, "user")
      : undefined;

    const user = await AuthRepository.create({
      name: input.name,
      email: input.email,
      passwordHash: await AuthService.hashPassword(input.password),
      ...(avatarUrl ? { avatarUrl } : {}),
    });

    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = AuthService.generateToken(
      payload,
      ACCESS_SECRET,
      ACCESS_EXPIRES_IN,
    );
    const refreshToken = AuthService.generateToken(
      payload,
      REFRESH_SECRET,
      REFRESH_EXPIRES_IN,
    );
    const { passwordHash: _passwordHash, ...safeUser } = user;

    res.cookie("refresh-token", refreshToken, cookieConfig).send({
      message: "Sign up success!",
      data: { token: accessToken, user: safeUser },
    });
  },

  async signIn(req: Request, res: Response) {
    const input = credentialsSchema.parse(req.body);
    const user = await AuthRepository.findAuthCredentialsByEmail(input.email);
    if (
      !user?.passwordHash ||
      !(await AuthService.comparePassword(input.password, user.passwordHash))
    ) {
      throw new AppError("Invalid email or password!", 401);
    }

    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = AuthService.generateToken(
      payload,
      ACCESS_SECRET,
      ACCESS_EXPIRES_IN,
    );
    const refreshToken = AuthService.generateToken(
      payload,
      REFRESH_SECRET,
      REFRESH_EXPIRES_IN,
    );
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
    const accessToken = AuthService.generateToken(
      payload,
      ACCESS_SECRET,
      ACCESS_EXPIRES_IN,
    );
    const refreshToken = AuthService.generateToken(
      payload,
      REFRESH_SECRET,
      REFRESH_EXPIRES_IN,
    );

    res.cookie("refresh-token", refreshToken, cookieConfig).send({
      message: "Sign in success!",
      data: { token: accessToken },
    });
  },

  async getAuthCredential(req: Request, res: Response) {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);

    const user = await AuthRepository.findById(req.auth.id);
    if (!user) throw new AppError("User not found!", 404);

    res.send({
      message: "Auth credentials retrieved successfully!",
      data: user,
    });
  },
};

export default AuthController;
