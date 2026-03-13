import { Request, Response, NextFunction } from "express";

export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
};