import { pool } from '../config/db.js'
import { timeSlots } from '../constants/readings.js'

export async function getReports(userId, ranges) {
  const { daily, monthToDate, monthly } = ranges
  // One snapshot for all periods, including the ordered details of the selected day.
  const { rows } = await pool.query(`
    WITH periods (period, first_day, last_day) AS (
      VALUES ('daily', $2::date, $2::date),
             ('monthToDate', $3::date, $2::date),
             ('monthly', $4::date, $5::date)
    )
    SELECT period,
           MAX(glucose_value) AS highest,
           MIN(glucose_value) AS lowest,
           ROUND(AVG(glucose_value), 1)::float8 AS average,
           (COUNT(*) FILTER (WHERE id IS NOT NULL))::int AS count,
           JSON_AGG(
             JSON_BUILD_OBJECT(
               'id', id, 'readingDate', TO_CHAR(reading_date, 'YYYY-MM-DD'),
               'timeSlot', time_slot, 'glucoseValue', glucose_value
             ) ORDER BY array_position($6::text[], time_slot::text)
           ) FILTER (WHERE period = 'daily' AND id IS NOT NULL) AS readings
    FROM periods
    LEFT JOIN public.readings
      ON user_id = $1 AND reading_date BETWEEN first_day AND last_day
    GROUP BY period
  `, [userId, daily.startDate, monthToDate.startDate, monthly.startDate, monthly.endDate, timeSlots])

  const reports = {}
  for (const { period, readings, ...summary } of rows) {
    reports[period] = { ...ranges[period], ...summary }
    if (period === 'daily') reports.daily.readings = readings ?? []
  }
  return reports
}
