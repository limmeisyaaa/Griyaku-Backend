import { UserRole } from "../generated/prisma";

export interface AuthPayload {
	id: string;
	email: string;
	role: UserRole;
	iat?: number;
	exp?: number;
}

declare global {
	namespace Express {
		interface Request {
			auth: AuthPayload;
		}
	}
}