import express from 'express';

import {
  createReading,
  getReadingById,
  getReadings,
  updateReading,
  deleteReading,
} from '../Controller/reading.controller.js';

import { authMiddleware } from '../Middleware/auth.middleware.js';

const readingRouter = express.Router();


readingRouter.post('/', createReading);

readingRouter.get('/', getReadings);

readingRouter.get('/:id', getReadingById);

readingRouter.patch('/:id', updateReading);

readingRouter.delete('/:id', deleteReading);

export default readingRouter;