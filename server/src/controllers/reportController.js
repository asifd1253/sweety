import * as reports from '../services/reportService.js'
import { getReportDateRanges, todayInKolkata } from '../utils/date.js'
import { reportSchema } from '../validators/reportValidator.js'
import { AppError } from '../middleware/errorHandler.js'
import { validate } from '../validators/validate.js'

export async function getReports(req, res) {
  if (req.body && Object.keys(req.body).length) {
    throw new AppError(400, 'Please correct the highlighted fields.', { body: 'Please omit the request body.' })
  }
  const { date = todayInKolkata() } = validate(reportSchema, req.query, 'query')
  const data = await reports.getReports(req.user.id, getReportDateRanges(date))
  res.json({ success: true, data: { selectedDate: date, ...data } })
}
