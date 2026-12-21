import { z } from 'zod';
import { ReadingSlot } from '../../generated/prisma/enums.ts';
import { ApiError } from '../utils/ApiError.js';
const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function isTodayOrEarlier(date) {
  const today = calendar.format(new Date());
  return date <= today;
}

const dateError = 'Enter a valid date in YYYY-MM-DD format.';
const readingDate = z.iso.date(dateError)
  .refine((date) => !date.startsWith('0000'), dateError)
  .refine(isTodayOrEarlier, 'Date cannot be in the future.')
  .transform((date) => new Date(date + 'T00:00:00.000Z'));

function valueError(issue) {
  const value = issue.input;
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    return 'Please enter a glucose value.';
  }
  return 'Glucose value must be a whole number.';
}

const rangeError = 'Value must be between 40 and 600 mg/dl.';
const readingSchema = z.strictObject({
  date: readingDate,
  slot: z.enum(ReadingSlot, 'Select a valid reading slot.'),
  value: z.int({ error: valueError }).min(40, rangeError).max(600, rangeError),
});


// Only accept the exact millisecond timestamp returned by the API.
const version = z.iso.datetime({
  precision: 3,
  error: 'A valid updatedAt is required. Refresh the reading and try again.',
}).transform(value => new Date(value));

const updateSchema = readingSchema.partial().extend({ updatedAt: version }).refine(
  (input) => input.date !== undefined || input.slot !== undefined || input.value !== undefined,
  'Provide at least one field to update.',
);

const filterSchema = z.strictObject({ date: readingDate.optional() });


function positiveInteger(name, max) {
  const message = `${name} must be a whole number between 1 and ${max}.`;
  return z.string(message)
    .regex(/^[1-9]\d*$/, message)
    .transform(Number)
    .refine(value => value <= max, message);
}


const readingListSchema = filterSchema.extend({
  page: positiveInteger('Page', 2147483647).optional(),
  limit: positiveInteger('Limit', 100).optional(),
});

function validate(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const issue = result.error.issues[0];
  if (issue.code === 'unrecognized_keys') {
    throw new ApiError('VALIDATION_ERROR', 'Unexpected reading field.');
  }
  throw new ApiError('VALIDATION_ERROR', issue.message);
}

export function validateUserId(userId) {
  if (!z.uuid().safeParse(userId).success) {
    throw new ApiError('UNAUTHENTICATED', 'Please sign in.');
  }
}

export function validateReadingId(readingId) {
  validate(z.uuid('Invalid reading ID.'), readingId);
}

export const validateReading = (input) => validate(readingSchema, input);
export const validateReadingVersion = (input) => validate(version, input);
export const validateReadingChanges = (input) => validate(updateSchema, input);
export const validateReadingFilters = (query) => validate(filterSchema, query);
export const validateReadingList = (query) => validate(readingListSchema, query);
