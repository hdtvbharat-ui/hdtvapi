import { Request, Response, NextFunction } from "express";
import jwt, { SignOptions } from "jsonwebtoken";
import { userModel, UserRole } from "../models/userModel";

const phoneNumberPattern = /^\d{10}$/;
const defaultPage = 1;
const defaultLimit = 10;
const jwtSecret = process.env.JWT_SECRET || "development_jwt_secret";
const jwtExpiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];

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

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      jwtSecret,
      { expiresIn: jwtExpiresIn }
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