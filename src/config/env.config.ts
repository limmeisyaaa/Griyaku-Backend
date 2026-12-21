import "dotenv/config";

export const APP_NAME = process.env.APP_NAME;
export const APP_PORT = process.env.APP_PORT;
export const APP_URL = process.env.APP_URL || "http://localhost:8888";

export const DATABASE_URL = process.env.DATABASE_URL;
export const DIRECT_URL = process.env.DIRECT_URL;

export const APP_ENV = process.env.APP_ENV;

export const IS_PROD = APP_ENV === "production";

export const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

export const SALT_ROUNDS = process.env.SALT_ROUNDS || 10;

export const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "fallback-secret-access";
export const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "fallback-secret-refresh";
export const ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || "1m";
export const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "1d";

export const CLOUDINARY_URL = process.env.CLOUDINARY_URL || "";
export const DIRECTORY_CLOUDINARY = process.env.DIRECTORY_CLOUDINARY;

export const EMAIL_VERIFICATION_DURATION_MS = process.env.EMAIL_VERIFICATION_DURATION_MS || 3600000;
export const PASSWORD_RESET_DURATION_MS = process.env.PASSWORD_RESET_DURATION_MS || 3600000;

export const SMTP_HOST = process.env.SMTP_HOST || "";
export const SMTP_PORT = process.env.SMTP_PORT || 587;
export const SMTP_USER = process.env.SMTP_USER || "";
export const SMTP_PASS = process.env.SMTP_PASS || "";
export const SMTP_SENDER = process.env.SMTP_SENDER || "";

export const GOOGLE_AUTH_CLIENT_ID = process.env.GOOGLE_AUTH_CLIENT_ID || "";
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";

export const PAYMENT_DEADLINE_MS: number =
  Number(process.env.PAYMENT_DEADLINE_MS) || 3600000;
export const ORDER_EXPIRY_CRON: string =
  process.env.ORDER_EXPIRY_CRON || "* * * * *";
