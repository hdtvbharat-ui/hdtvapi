import { Router } from "express";
import { forgotPasswordUser, getUsers, signInUser, signUpUser, toggleUserActiveStatus } from "../controllers/userController";

const userRouter = Router();

userRouter.get("/", getUsers);
userRouter.post("/forgot-password", forgotPasswordUser);
userRouter.post("/signup", signUpUser);
userRouter.post("/signin", signInUser);
userRouter.patch("/:id/active", toggleUserActiveStatus);

export default userRouter;