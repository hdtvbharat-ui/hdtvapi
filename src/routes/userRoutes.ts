import { Router } from "express";
import { getUsers, signInUser, signUpUser } from "../controllers/userController";

const userRouter = Router();

userRouter.get("/", getUsers);
userRouter.post("/signup", signUpUser);
userRouter.post("/signin", signInUser);

export default userRouter;