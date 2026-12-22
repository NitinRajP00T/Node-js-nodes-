import express from "express";
import { register, login, refresh_token } from "../controller/Login_Register.controller.js";

const routes = express.Router();
routes.post("/register", register);
routes.post("/login", login);
routes.post("/refresh-token", refresh_token);

export default routes;