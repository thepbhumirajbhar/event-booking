import { AppError } from "../errors/AppError";
import { LoginInput, RegisterInput } from "../types/auth";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function parseRegisterInput(input: RegisterInput): {
  name: string;
  email: string;
  password: string;
} {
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

  return { name, email, password };
}

export function parseLoginInput(input: LoginInput): {
  email: string;
  password: string;
} {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!EMAIL_REGEX.test(email) || !password) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Valid email and password are required"
    );
  }

  return { email, password };
}