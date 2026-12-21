import express from 'express';
import cookieParser from 'cookie-parser';
import authRouter from './src/Routes/auth.route.js';
import readingRouter from './src/Routes/reading.route.js';
import reportRouter from './src/Routes/report.route.js';
import { doctorsRouter, patientsRouter } from './src/Routes/doctorPatient.route.js';
import { errorHandler, notFound } from './src/Middleware/error.middleware.js';
import { authMiddleware } from './src/Middleware/auth.middleware.js';
import { requireRole } from './src/Middleware/role.middleware.js';

const app = express();
const patientOnly = requireRole('PATIENT');
const doctorOnly = requireRole('DOCTOR');

app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => {
  res.json({
    success: 'true',
    Message: 'Server connected successfully',
  });
});

app.use('/api/auth', authRouter);

app.use('/api/readings', authMiddleware, patientOnly, readingRouter);
app.use('/api/reports', authMiddleware, patientOnly, reportRouter);
app.use('/api/doctors', authMiddleware, patientOnly, doctorsRouter);
app.use('/api/patients', authMiddleware, doctorOnly, patientsRouter);


app.use(notFound);
app.use(errorHandler);

export default app;
