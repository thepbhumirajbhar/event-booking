import bcrypt from "bcryptjs";
import { AppError } from "../errors/AppError";
import { UserRepository } from "../repositories/userRepository";
import { PublicUser, RegisterInput } from "../types/auth";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SALT_ROUNDS = 10;

export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const email =
      typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    const password = typeof input.password === "string" ? input.password : "";

    if (!name) {
      throw new AppError(400, "VALIDATION_ERROR", "Name is required");
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new AppError(400, "VALIDATION_ERROR", "Valid email is required");
    }
    if (password.length < 8) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Password must be at least 8 characters"
      );
    }

    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new AppError(409, "EMAIL_TAKEN", "Email is already registered");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Always force role to 'user' on public registration.
    return this.userRepo.createUser({
      name,
      email,
      passwordHash,
      role: "user",
    });
  }
}