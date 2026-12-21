import express from 'express';
import {
  getDoctors,
  sendRequest,
  getMyRequests,
  getPatientRequests,
  respondToRequest,
  getMyPatients,
  getPatientReports,
} from '../Controller/doctorPatient.controller.js';

// Patients browse doctors and send requests.
export const doctorsRouter = express.Router();
doctorsRouter.get('/', getDoctors);
doctorsRouter.get('/requests', getMyRequests);
doctorsRouter.post('/:doctorId/requests', sendRequest);

// Doctors review requests and see their accepted patients.
export const patientsRouter = express.Router();
patientsRouter.get('/', getMyPatients);
patientsRouter.get('/:patientId/reports', getPatientReports);
patientsRouter.get('/requests', getPatientRequests);
patientsRouter.patch('/requests/:requestId', respondToRequest);
