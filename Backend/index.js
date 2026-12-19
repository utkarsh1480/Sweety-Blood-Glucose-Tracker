import express from 'express';
import cookieParser from 'cookie-parser';
import authRouter from './src/Routes/auth.route.js';
import { errorHandler, notFound } from './src/Middleware/error.middleware.js';

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => {
  res.json({
    success: 'true',
    Message: 'Server connected successfully',
  });
});

app.use('/api/auth', authRouter);

// Keep these after all application routes.
app.use(notFound);
app.use(errorHandler);

export default app;
