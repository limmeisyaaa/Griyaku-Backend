import bcrypt from "bcryptjs";
import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import {
  ACCESS_EXPIRES_IN,
  ACCESS_SECRET,
  APP_URL,
  CLIENT_URL,
  REFRESH_EXPIRES_IN,
  REFRESH_SECRET,
  SALT_ROUNDS,
} from "../../config/env.config";
import { Prisma, UserRole } from "../../generated/prisma";
import AppError from "../../errors/app-error";
import AuthRepository from "./auth.repository";
import sendEmail from "../nodemailer/mailer.service";
import renderVerificationEmail from "../../templates/emails/verification-email.template";
import renderForgotPasswordEmail from "../../templates/emails/forgot-password.template";
import { resolve } from "node:path";
import renderEmailChangeVerificationEmail from "../../templates/emails/email-change-verification.template";

const AuthService = {
	async checkExpiredPasswordResetToken(id: string): Promise<boolean> {
		const reset = await AuthRepository.findLastExpiredPasswordReset(id);
		return !reset || reset.expiredAt <= new Date();
	},

	async hashPassword(password: string) {
		return await bcrypt.hash(password, Number(SALT_ROUNDS));
	},

	async comparePassword(password: string, hashedPassword: string) {
		return await bcrypt.compare(password, hashedPassword);
	},

	async completePasswordReset(token: string, password: string): Promise<void> {
		const tokenHash = createHash("sha256").update(token).digest("hex");
		const invalidLinkMessage =
			"Password reset link is invalid, expired, or already used!";
		const reset = this.requireUser(
			await AuthRepository.findPasswordResetByToken(tokenHash),
			invalidLinkMessage,
			400,
		);

		if (
			reset.isUsed ||
			reset.expiredAt <= new Date() ||
			reset.user.provider !== null ||
			!reset.user.passwordHash ||
			!reset.user.isVerified
		) {
			throw new AppError(invalidLinkMessage, 400);
		}

		const currentPasswordHash = reset.user.passwordHash;
		if (await this.comparePassword(password, currentPasswordHash)) {
			throw new AppError(
				"New password must be different from your current password!",
				400,
			);
		}

		const passwordHash = await this.hashPassword(password);
		await AuthRepository.completePasswordReset(
				reset.id,
				reset.userId,
				passwordHash,
				currentPasswordHash,
			);
	},

	async changePassword(
		userId: string,
		email: string,
		role: UserRole,
		password: string,
	): Promise<void> {
		const user = this.requireUser(
			await AuthRepository.findAuthCredentialsByEmailAndRole(email, role),
			"User not found!",
			404,
		);

		if (await this.comparePassword(password, user.passwordHash || "")) {
			throw new AppError(
				"New password must be different from your current password!",
				400,
			);
		}

		const passwordHash = await this.hashPassword(password);
		await AuthRepository.updatePassword(userId, passwordHash);
	},

	requireUser<T>(user: T | null | undefined, message: string, status: number): T {
		if (user === null || user === undefined) {
			throw new AppError(message, status);
		}
		return user;
	},

	generateToken(payload: JwtPayload, secret: string, expiresIn: string) {
		return jwt.sign(payload, secret, { expiresIn } as SignOptions);
	},

	createSessionTokens(payload: JwtPayload) {
		return {
			accessToken: this.generateToken(
				payload,
				ACCESS_SECRET,
				ACCESS_EXPIRES_IN,
			),
			refreshToken: this.generateToken(
				payload,
				REFRESH_SECRET,
				REFRESH_EXPIRES_IN,
			),
		};
	},

	sendVerificationEmail(email: string, token: string, role: UserRole) {
		const verificationUrl = `${CLIENT_URL.replace(/\/+$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
		return sendEmail(
			renderVerificationEmail({ email, verificationUrl, role }),
			email,
			"Verify Account - Griyaku",
			[
				{
					filename: "Griyaku_Horizontal.png",
					path: resolve(process.cwd(), "public", "Griyaku_Horizontal.png"),
					cid: "griyaku-logo",
				},
			],
		);
	},

	sendEmailChangeVerificationEmail(email: string, token: string) {
		const verificationUrl = `${CLIENT_URL.replace(/\/+$/, "")}/email-change/verify?token=${encodeURIComponent(token)}`;
		return sendEmail(
			renderEmailChangeVerificationEmail(email, verificationUrl),
			email,
			"Verify New Email - Griyaku",
			[
				{
					filename: "Griyaku_Horizontal.png",
					path: resolve(process.cwd(), "public", "Griyaku_Horizontal.png"),
					cid: "griyaku-logo",
				},
			],
		);
	},

	sendPasswordResetEmail(email: string, token: string) {
		const resetUrl = `${CLIENT_URL.replace(/\/+$/, "")}/reset-password?token=${encodeURIComponent(token)}`;
		return sendEmail(
			renderForgotPasswordEmail({ email, resetUrl }),
			email,
			"Reset Password - Griyaku",
			[
				{
					filename: "Griyaku_Horizontal.png",
					path: resolve(process.cwd(), "public", "Griyaku_Horizontal.png"),
					cid: "griyaku-logo",
				},
			],
		);
	},

	verifyToken(token: string, secret: string) {
		return jwt.verify(token, secret);
	},
};

export default AuthService;