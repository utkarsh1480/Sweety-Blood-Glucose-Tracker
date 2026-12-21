import { prisma } from '../config/db.js';
import * as reportService from './report.service.js';
import { ApiError } from '../utils/ApiError.js';
import {
  validateSessionId,
  validateDoctorId,
  validatePatientId,
  validateRequestId,
  validateResponse,
} from '../Validator/doctorPatient.validation.js';

const profile = { id: true, name: true };
const requestFields = { id: true, status: true, createdAt: true, updatedAt: true };

// The first argument of each service comes from the signed-in session.
async function checkUser(userId, role) {
  validateSessionId(userId);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user) throw new ApiError('USER_NOT_FOUND', 'Please sign in again.');
  if (user.role !== role) throw new ApiError('FORBIDDEN', 'You cannot perform this action.');
}

export async function getDoctors(patientId) {
  await checkUser(patientId, 'PATIENT');
  const doctors = await prisma.user.findMany({
    where: { role: 'DOCTOR' },
    select: {
      ...profile,
      receivedRequests: { where: { patientId }, select: { status: true } },
    },
    orderBy: { name: 'asc' },
  });

  // The database allows at most one request per doctor and patient.
  return doctors.map(doctor => ({
    id: doctor.id,
    name: doctor.name,
    status: doctor.receivedRequests[0]?.status ?? null,
  }));
}

export async function sendRequest(patientId, doctorId) {
  validateDoctorId(doctorId);
  await checkUser(patientId, 'PATIENT');

  const doctor = await prisma.user.findUnique({
    where: { id: doctorId, role: 'DOCTOR' },
    select: { id: true },
  });
  if (!doctor) throw new ApiError('DOCTOR_NOT_FOUND', 'Doctor not found.');

  const existing = await prisma.doctorPatient.findUnique({
    where: { doctorId_patientId: { doctorId, patientId } },
    select: { id: true, status: true },
  });

  if (existing?.status === 'PENDING') {
    throw new ApiError('REQUEST_CONFLICT', 'You already sent a request to this doctor.');
  }
  if (existing?.status === 'ACCEPTED') {
    throw new ApiError('REQUEST_CONFLICT', 'You are already connected to this doctor.');
  }

  try {
    if (existing) {
      // Reuse a rejected request so we keep one row per pair.
      return await prisma.doctorPatient.update({
        where: { id: existing.id, status: 'REJECTED' },
        data: { status: 'PENDING' },
        select: requestFields,
      });
    }

    return await prisma.doctorPatient.create({
      data: { patientId, doctorId },
      select: requestFields,
    });
  } catch (error) {
    // Another request may have succeeded between the lookup and the write.
    if (error.code === 'P2002' || error.code === 'P2025') {
      throw new ApiError('REQUEST_CONFLICT', 'Request already changed. Refresh and try again.');
    }
    throw error;
  }
}

export async function getMyRequests(patientId) {
  await checkUser(patientId, 'PATIENT');
  return prisma.doctorPatient.findMany({
    where: { patientId, doctor: { role: 'DOCTOR' } },
    select: { ...requestFields, doctor: { select: profile } },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getPatientRequests(doctorId) {
  await checkUser(doctorId, 'DOCTOR');
  return prisma.doctorPatient.findMany({
    where: { doctorId, status: 'PENDING', patient: { role: 'PATIENT' } },
    select: { ...requestFields, patient: { select: profile } },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function respondToRequest(doctorId, requestId, input) {
  validateRequestId(requestId);
  const { status } = validateResponse(input);
  await checkUser(doctorId, 'DOCTOR');

  try {
    // Check ownership and status in the update itself so only one response wins.
    return await prisma.doctorPatient.update({
      where: { id: requestId, doctorId, status: 'PENDING', patient: { role: 'PATIENT' } },
      data: { status },
      select: requestFields,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new ApiError('REQUEST_NOT_FOUND', 'Pending request not found.');
    }
    throw error;
  }
}

export async function getMyPatients(doctorId) {
  await checkUser(doctorId, 'DOCTOR');
  const connections = await prisma.doctorPatient.findMany({
    where: { doctorId, status: 'ACCEPTED', patient: { role: 'PATIENT' } },
    select: { patient: { select: profile } },
    orderBy: { updatedAt: 'desc' },
  });
  return connections.map(connection => connection.patient);
}

export async function getPatientReports(doctorId, patientId, query) {
  validateSessionId(doctorId);
  validatePatientId(patientId);

  // Check the signed-in doctor's assignment before reading any glucose data.
  const assignment = await prisma.doctorPatient.findUnique({
    where: {
      doctorId_patientId: { doctorId, patientId },
      status: 'ACCEPTED',
      doctor: { role: 'DOCTOR' },
      patient: { role: 'PATIENT' },
    },
    select: { patientId: true },
  });

  if (!assignment) {
    throw new ApiError('FORBIDDEN', 'You do not have access to this patient’s reports.');
  }

  return reportService.getReports(assignment.patientId, query);
}
