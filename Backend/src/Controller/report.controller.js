import * as reportService from '../Services/report.service.js';

export async function getReports(req, res) {
  const reports = await reportService.getReports(req.userId, req.query);

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    data: reports,
  });
}
