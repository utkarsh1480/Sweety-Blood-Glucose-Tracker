import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

const email = z.string('Enter an email address.')
  .trim()
  .toLowerCase()
  .max(255, 'Email must contain at most 255 characters.')
  .pipe(z.email('Enter a valid email address.'));

// Validate without trimming or changing the password. bcrypt uses at most 72 bytes.
const password = z.string('Enter a password.')
  .refine((value) => value.trim().length > 0, 'Enter a password.')
  .refine((value) => !/[\t\r\n]/.test(value), 'Password cannot contain tabs or line breaks.')
  .refine((value) => Array.from(value).length >= 8, 'Password must contain at least 8 characters.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes.');

const login = z.object({ email, password });
const registration = login.extend({
  // Public signups use the database default (PATIENT).
  role: z.never('You cannot choose a role during registration.').optional(),
  name: z.string('Enter your name.').trim()
    .min(1, 'Enter your name.')
    .max(100, 'Name must contain at most 100 characters.'),
});

function validate(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const message = issue.path.length ? issue.message : 'Send a JSON object with your details.';
    throw new ApiError('VALIDATION_ERROR', message);
  }
  return result.data;
}

export const validateRegistration = (input) => validate(registration, input);
export const validateLogin = (input) => validate(login, input);
