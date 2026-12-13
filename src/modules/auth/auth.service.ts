import bcrypt from "bcryptjs";
import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import {
  ACCESS_EXPIRES_IN,
  ACCESS_SECRET,
  CLIENT_URL,
  REFRESH_EXPIRES_IN,
  REFRESH_SECRET,
  SALT_ROUNDS,
} from "../../config/env.config";
import { randomBytes } from "node:crypto";
import { UserRole } from "../../generated/prisma";
import AppError from "../../errors/app-error";
import sendEmail from "../nodemailer/mailer.service";
import renderVerificationEmail from "../../templates/emails/verification-email.template";
import renderForgotPasswordEmail from "../../templates/emails/forgot-password.template";
import { resolve } from "node:path";

const AuthService = {
	async hashPassword(password: string) {
		return await bcrypt.hash(password, Number(SALT_ROUNDS));
	},

	async comparePassword(password: string, hashedPassword: string) {
		return await bcrypt.compare(password, hashedPassword);
	},

	requireUser<T>(user: T | null | undefined, message: string, status: number): T {
		if (user === null || user === undefined) {
			throw new AppError(message, status);
		}
		return user;
	},

	async generateReferralCode(){
		return randomBytes(4).toString("hex").toUpperCase();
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