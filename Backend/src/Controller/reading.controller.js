import * as readingService from '../Services/reading.service.js';

export async function createReading(req, res) {
  const reading = await readingService.createReading(req.userId, req.body);

  res.set('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Reading added successfully.',
    data: { reading },
  });
}

export async function getReadings(req, res) {
  const readings = await readingService.getReadings(req.userId, req.query);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    data: { readings },
  });
}

export async function getReadingById(req, res) {
  const readingId = req.params.id;
  const reading = await readingService.getReadingById(req.userId, readingId);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    data: { reading },
  });
}

export async function updateReading(req, res) {
  const readingId = req.params.id;
  const reading = await readingService.updateReading(req.userId, readingId, req.body);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    message: 'Reading updated successfully.',
    data: { reading },
  });
}

export async function deleteReading(req, res) {
  const readingId = req.params.id;
  const deletedReading = await readingService.deleteReading(req.userId, readingId, req.query.updatedAt);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    message: 'Reading deleted successfully.',
    data: { id: deletedReading.id },
  });
}
