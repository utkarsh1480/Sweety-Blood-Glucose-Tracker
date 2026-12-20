import express from 'express';
import { getReports } from '../Controller/report.controller.js';

const reportRouter = express.Router();

reportRouter.get('/', getReports);

export default reportRouter;
