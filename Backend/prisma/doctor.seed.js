import { randomBytes } from 'node:crypto';
import { prisma } from '../src/config/db.js';
import { hashPassword } from '../src/utils/password.js';
import { buildReadings } from './buildReadings.js';

const doctorEmail = 'doctor@example.com';
const patientEmail = 'patient@example.com';

async function main() {
  // Never attach a demo doctor to an existing account.
  const existingUser = await prisma.user.findFirst({
    where: { email: { in: [doctorEmail, patientEmail], mode: 'insensitive' } },
    select: { id: true },
  });

  if (existingUser) {
    console.log('A demo email is already in use. Skipped both accounts. Nothing changed.');
    return;
  }

  const doctorPassword = randomBytes(12).toString('base64url');
  const patientPassword = randomBytes(12).toString('base64url');
  const doctorHash = await hashPassword(doctorPassword);
  const patientHash = await hashPassword(patientPassword);
  const readings = buildReadings();

  // If any step fails, PostgreSQL rolls back the whole demo setup.
  await prisma.$transaction(async tx => {
    const doctor = await tx.user.create({
      data: { name: 'Dr. Sharma', email: doctorEmail, passwordHash: doctorHash, role: 'DOCTOR' },
      select: { id: true },
    });

    const patient = await tx.user.create({
      data: {
        name: 'Demo Patient',
        email: patientEmail,
        passwordHash: patientHash,
        role: 'PATIENT',
        readings: { create: readings },
      },
      select: { id: true },
    });

    await tx.doctorPatient.create({
      data: { doctorId: doctor.id, patientId: patient.id, status: 'ACCEPTED' },
    });
  });

  console.log('Created the demo pair with', readings.length, 'sample readings.');
  console.log('Save these demo credentials now. They are shown only once.');
  console.log('Doctor:', doctorEmail, doctorPassword);
  console.log('Patient:', patientEmail, patientPassword);
}

main()
  .catch(error => {
    console.error('Doctor seed failed. Check the database connection and migrations.', error.code ?? '');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
