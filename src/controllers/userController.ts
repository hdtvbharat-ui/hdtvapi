import { randomInt } from "crypto";
import { Request, Response, NextFunction } from "express";
import jwt, { SignOptions } from "jsonwebtoken";
import mongoose from "mongoose";
import { userModel, UserRole } from "../models/userModel";
import { sendPasswordResetOtpEmail } from "../services/emailService";

const phoneNumberPattern = /^\d{10}$/;
const defaultPage = 1;
const defaultLimit = 10;
const forgotPasswordOtpExpiresInMs = 10 * 60 * 1000;

const getJwtConfig = (): { secret: string; expiresIn: SignOptions["expiresIn"] } => ({
  secret: process.env.JWT_SECRET || "development_jwt_secret",
  expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"]
});

export const getUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = Number.parseInt(req.query.page as string, 10) || defaultPage;
    const limit = Number.parseInt(req.query.limit as string, 10) || defaultLimit;

    if (page < 1 || limit < 1) {
      next(new Error("Page and limit must be positive numbers."));
      return;
    }

    const result = await userModel.getAll({ page, limit });

    res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      data: result.users,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

export const signUpUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const {
    name,
    number,
    email,
    password,
    role
  } = req.body as {
    name?: string;
    number?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  };

  if (!name || !number || !email || !password || role === undefined || role === null) {
    next(new Error("Name, number, email, password, and role are required."));
    return;
  }

  if (!phoneNumberPattern.test(number.trim())) {
    next(new Error("Number must be exactly 10 digits and numeric."));
    return;
  }

  try {
    const user = await userModel.signUp({ name, number, email, password, role });

    res.status(201).json({
      success: true,
      message: "User signed up successfully.",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

export const signInUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { email, number, mobile, password } = req.body as {
    email?: string;
    number?: string;
    mobile?: string;
    password?: string;
  };

  const identifier = email ?? number ?? mobile;

  if (!identifier || !password) {
    next(new Error("Email or number and password are required."));
    return;
  }

  try {
    const user = await userModel.signIn({ identifier, password });

    if (!user) {
      next(new Error("Invalid email or password."));
      return;
    }

    const jwtConfig = getJwtConfig();
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      jwtConfig.secret,
      { expiresIn: jwtConfig.expiresIn }
    );

    res.status(200).json({
      success: true,
      message: "User signed in successfully.",
      data: {
        user,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPasswordUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { email } = req.body as {
    email?: string;
  };

  if (!email) {
    next(new Error("Email is required."));
    return;
  }

  try {
    const otp = randomInt(100000, 1000000).toString();
    const otpExpiry = Date.now() + forgotPasswordOtpExpiresInMs;
    const hasUser = await userModel.setForgotPasswordOtp({ email, otp, otpExpiry });

    if (hasUser) {
      await sendPasswordResetOtpEmail(email.trim().toLowerCase(), otp);
    }

    res.status(200).json({
      success: true,
      message: "If the email exists, an OTP has been sent."
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUserActiveStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const { isActive } = req.body as {
    isActive?: boolean;
  };

  if (!mongoose.Types.ObjectId.isValid(id)) {
    next(new Error("Valid user id is required."));
    return;
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    next(new Error("isActive must be a boolean when provided."));
    return;
  }

  try {
    const user = await userModel.setUserActiveStatus({ userId: id, isActive });

    if (!user) {
      next(new Error("User not found."));
      return;
    }

    res.status(200).json({
      success: true,
      message: `User marked as ${user.isActive ? "active" : "inactive"}.`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};