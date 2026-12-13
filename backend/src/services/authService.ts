import bcrypt from "bcryptjs";
import { AppError } from "../errors/AppError";
import { toPublicUser, UserRepository } from "../repositories/userRepository";
import { LoginInput, LoginResult, PublicUser, RegisterInput } from "../types/auth";
import { parseLoginInput, parseRegisterInput } from "../utils/authValidation";
import { signAuthToken } from "../utils/jwt";

const SALT_ROUNDS = 10;

export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const { name, email, password } = parseRegisterInput(input);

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

  async login(input: LoginInput): Promise<LoginResult> {
    const { email, password } = parseLoginInput(input);

    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return { token, user: toPublicUser(user) };
  }
}