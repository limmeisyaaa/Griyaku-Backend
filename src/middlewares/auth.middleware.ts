import type { NextFunction, Request, Response } from "express";
import { UserRole } from "../generated/prisma";
import AppError from "../errors/app-error";
import AuthService from "../modules/auth/auth.service";
import { ACCESS_SECRET } from "../config/env.config";
import { AuthPayload } from "../interfaces/auth-payload.interface";

export const verifyAccessToken = async (
  req: Request, 
  res: Response, 
  next: NextFunction
) => {
  const token = req.headers.authorization?.split(' ')[1] || "";
  if (!token) throw new AppError("A valid bearer token is required!", 401);

  const decoded = AuthService.verifyToken(token, ACCESS_SECRET);

  if (!decoded) throw new AppError("Access token is invalid or expired!", 401);

  const payload = decoded as AuthPayload;
  if (
    !payload.id ||
    !payload.email ||
    !Object.values(UserRole).includes(payload.role)
  ) {
    throw new AppError("Access token is invalid or expired!", 401);
  }

  req.auth = payload;
  
  next();
};

export const roleGuard = (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) throw new AppError("Authentication is required!", 401);
    if (roles.length > 0 && !roles.includes(req.auth.role)) {
      throw new AppError("Insufficient user role!", 403);
    }

    next();
  };