import express from 'express';
import { register, login, logout, getMe } from '../Controller/auth.controller.js';
import { authMiddleware } from '../Middleware/auth.middleware.js';

const authRouter = express.Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/logout', logout);
authRouter.get(['/getMe', '/me'], authMiddleware, getMe);

export default authRouter;
