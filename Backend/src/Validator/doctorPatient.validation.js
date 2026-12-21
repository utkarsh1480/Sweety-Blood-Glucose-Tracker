import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

const responseSchema = z.strictObject({
  status: z.enum(['ACCEPTED', 'REJECTED'], 'Choose ACCEPTED or REJECTED.'),
});

export function validateSessionId(userId) {
  if (!z.uuid().safeParse(userId).success) {
    throw new ApiError('UNAUTHENTICATED', 'Please sign in.');
  }
}

export function validateDoctorId(doctorId) {
  if (!z.uuid().safeParse(doctorId).success) {
    throw new ApiError('VALIDATION_ERROR', 'Invalid doctor ID.');
  }
}

export function validatePatientId(patientId) {
  if (!z.uuid().safeParse(patientId).success) {
    throw new ApiError('VALIDATION_ERROR', 'Invalid patient ID.');
  }
}

export function validateRequestId(requestId) {
  if (!z.uuid().safeParse(requestId).success) {
    throw new ApiError('VALIDATION_ERROR', 'Invalid request ID.');
  }
}

export function validateResponse(input) {
  const result = responseSchema.safeParse(input);
  if (!result.success) {
    throw new ApiError('VALIDATION_ERROR', 'Send only a status of ACCEPTED or REJECTED.');
  }
  return result.data;
}
