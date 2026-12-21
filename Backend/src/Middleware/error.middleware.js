import { ApiError } from '../utils/ApiError.js';

const statusByCode = {
  VALIDATION_ERROR: 400,
  INVALID_CREDENTIALS: 401,
  UNAUTHENTICATED: 401,
  INVALID_TOKEN: 401,
  USER_NOT_FOUND: 401,
  FORBIDDEN: 403,
  ROUTE_NOT_FOUND: 404,
  READING_NOT_FOUND: 404,
  DOCTOR_NOT_FOUND: 404,
  REQUEST_NOT_FOUND: 404,
  REQUEST_CONFLICT: 409,
  READING_CONFLICT: 409,
  EMAIL_ALREADY_EXISTS: 409,
  DUPLICATE_READING: 409,
  DAILY_LIMIT_REACHED: 409,
};

export function notFound(_req, _res, next) {
  next(new ApiError('ROUTE_NOT_FOUND', 'Route not found.'));
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  res.set('Cache-Control', 'no-store');
  function send(status, code, message) {
    return res.status(status).json({ success: false, code, message });
  }

  if (error instanceof ApiError && Object.hasOwn(statusByCode, error.code)) {
    return send(statusByCode[error.code], error.code, error.message);
  }

  // Express can reject a request body before it reaches our validators.
  switch (error.type) {
    case 'entity.parse.failed':
      return send(400, 'INVALID_JSON', 'Send a valid JSON request body.');
    case 'entity.too.large':
      return send(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
    case 'charset.unsupported':
    case 'encoding.unsupported':
      return send(415, 'UNSUPPORTED_ENCODING', 'Send the request body as UTF-8 JSON.');
    default:
      return send(500, 'INTERNAL_SERVER_ERROR', 'Something went wrong. Please try again.');
  }
}
