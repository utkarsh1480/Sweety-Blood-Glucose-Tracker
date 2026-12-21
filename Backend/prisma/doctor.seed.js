import { randomBytes } from 'node:crypto';
import { prisma } from '../src/config/db.js';
import { hashPassword } from '../src/utils/password.js';
import { buildReadings } from './buildReadings.js';

const doctorEmail = 'doctor@example.com';
const patientEmail = 'patient@example.com';

const doctors = [
  { name: 'Dr. Sharma', email: doctorEmail },
  { name: 'Dr. Aditi Mehta', email: 'aditi.mehta@example.com' },
  { name: 'Dr. Rohan Gupta', email: 'rohan.gupta@example.com' },
  { name: 'Dr. Priya Kapoor', email: 'priya.kapoor@example.com' },
  { name: 'Dr. Arjun Patel', email: 'arjun.patel@example.com' },
  { name: 'Dr. Ananya Rao', email: 'ananya.rao@example.com' },
  { name: 'Dr. Kabir Singh', email: 'kabir.singh@example.com' },
  { name: 'Dr. Neha Joshi', email: 'neha.joshi@example.com' },
  { name: 'Dr. Imran Khan', email: 'imran.khan@example.com' },
  { name: 'Dr. Kavya Nair', email: 'kavya.nair@example.com' },
  { name: 'Dr. Vivek Verma', email: 'vivek.verma@example.com' },
  { name: 'Dr. Ishita Das', email: 'ishita.das@example.com' },
  { name: 'Dr. Sameer Bose', email: 'sameer.bose@example.com' },
  { name: 'Dr. Fatima Ali', email: 'fatima.ali@example.com' },
  { name: 'Dr. Dev Malhotra', email: 'dev.malhotra@example.com' },
];

async function main() {
  const emails = doctors.map(doctor => doctor.email);
  const existingUsers = await prisma.user.findMany({
    where: { email: { in: [...emails, patientEmail], mode: 'insensitive' } },
    select: { email: true },
  });

  const usedEmails = new Set(existingUsers.map(user => user.email.toLowerCase()));
  const missingDoctors = doctors.filter(doctor => !usedEmails.has(doctor.email));

  if (missingDoctors.length === 0) {
    console.log('All demo doctor emails are already in use. Nothing changed.');
    return;
  }

  // Hash passwords before starting the database transaction.
  const passwords = new Map();
  const newDoctors = [];
  for (const doctor of missingDoctors) {
    const password = randomBytes(12).toString('base64url');
    passwords.set(doctor.email, password);
    newDoctors.push({ ...doctor, role: 'DOCTOR', passwordHash: await hashPassword(password) });
  }

  const createPair = !usedEmails.has(doctorEmail) && !usedEmails.has(patientEmail);
  const patientPassword = createPair ? randomBytes(12).toString('base64url') : null;
  const patientHash = createPair ? await hashPassword(patientPassword) : null;

  const created = await prisma.$transaction(async tx => {
    const added = await tx.user.createManyAndReturn({
      data: newDoctors,
      skipDuplicates: true,
      select: { id: true, email: true },
    });

    // Only link Dr. Sharma and the patient if both are new in this run.
    const doctor = added.find(user => user.email === doctorEmail);
    if (createPair && doctor) {
      const patient = await tx.user.create({
        data: {
          name: 'Demo Patient',
          email: patientEmail,
          passwordHash: patientHash,
          role: 'PATIENT',
          readings: { create: buildReadings() },
        },
        select: { id: true },
      });

      await tx.doctorPatient.create({
        data: { doctorId: doctor.id, patientId: patient.id, status: 'ACCEPTED' },
      });
    }
    return added;
  });

  console.log('New demo doctors:', created.length);
  if (created.length === 0) return;

  console.log('Save these demo credentials now. They are shown only once.');
  for (const doctor of created) {
    console.log('Doctor:', doctor.email, passwords.get(doctor.email));
  }
  if (createPair && created.some(doctor => doctor.email === doctorEmail)) {
    console.log('Patient:', patientEmail, patientPassword);
  }
}

main()
  .catch(error => {
    console.error('Doctor seed failed. Check the database connection and migrations.', error.code ?? '');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
