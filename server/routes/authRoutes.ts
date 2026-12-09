import { Router } from 'express';
import {
  authStatusHandler,
  currentUserHandler,
  loginHandler,
  logoutHandler,
  signupHandler,
} from '../controllers/authController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

export const authRouter = Router();

authRouter.get('/status', authStatusHandler);
authRouter.post('/signup', signupHandler);
authRouter.post('/login', loginHandler);
authRouter.get('/me', requireAuth, currentUserHandler);
authRouter.post('/logout', logoutHandler);
