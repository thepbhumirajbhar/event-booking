import { NextFunction, Request, Response } from "express";
import { AuthService } from "../services/authService";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = await this.authService.register(req.body ?? {});
      res.status(201).json({ user });
    } catch (err) {
      next(err);
    }
  };
}