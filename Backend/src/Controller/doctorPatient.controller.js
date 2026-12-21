import * as doctorPatientService from '../Services/doctorPatient.service.js';

export async function getDoctors(req, res) {
  const doctors = await doctorPatientService.getDoctors(req.userId);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: { doctors } });
}

export async function sendRequest(req, res) {
  const request = await doctorPatientService.sendRequest(req.userId, req.params.doctorId);

  res.set('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Request sent successfully.',
    data: { request },
  });
}

export async function getMyRequests(req, res) {
  const requests = await doctorPatientService.getMyRequests(req.userId);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: { requests } });
}

export async function getPatientRequests(req, res) {
  const requests = await doctorPatientService.getPatientRequests(req.userId);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: { requests } });
}

export async function respondToRequest(req, res) {
  const request = await doctorPatientService.respondToRequest(
    req.userId,
    req.params.requestId,
    req.body,
  );

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    message: request.status === 'ACCEPTED' ? 'Request accepted.' : 'Request rejected.',
    data: { request },
  });
}

export async function getMyPatients(req, res) {
  const patients = await doctorPatientService.getMyPatients(req.userId);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: { patients } });
}

export async function getPatientReports(req, res) {
  const reports = await doctorPatientService.getPatientReports(
    req.userId,
    req.params.patientId,
    req.query,
  );

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: reports });
}
