import jwt from "jsonwebtoken";
import { config } from "../config";
import { AppError } from "../errors/AppError";
import { AuthTokenPayload, UserRole } from "../types/auth";

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: "1h" });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (typeof decoded === "string" || !decoded.sub) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid or expired token");
    }
    return {
      sub: decoded.sub,
      email: String(decoded.email),
      role: decoded.role as UserRole,
    };
  } catch {
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired token");
  }
}