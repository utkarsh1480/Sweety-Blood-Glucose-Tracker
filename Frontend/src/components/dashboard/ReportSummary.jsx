import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { shortDate } from '@/lib/readingDates'

function summaryRows({ daily, monthToDate, previousMonth }) {
  return [
    { ...daily, period: 'Daily', dates: shortDate(daily.date) },
    {
      ...monthToDate,
      period: 'Month to date',
      dates: shortDate(monthToDate.startDate) + ' – ' + shortDate(monthToDate.endDate),
    },
    {
      ...previousMonth,
      period: 'Previous month',
      dates: shortDate(previousMonth.startDate) + ' – ' + shortDate(previousMonth.endDate),
    },
  ]
}

function ReportSummary({ reports, showLink = true }) {
  return (
    <section className="border-t pt-7 sm:pt-9">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-lg min-[360px]:text-xl font-semibold tracking-tight sm:text-[22px]">Report summary</h2>
        {showLink && (
          <Link to={'/reports?date=' + reports.daily.date} className="flex items-center gap-1 text-xs font-medium hover:underline sm:text-sm">
            View reports <ArrowUpRight size={16} />
          </Link>
        )}
      </div>

      <table className="w-full text-right text-xs tabular-nums sm:text-base">
        <thead className="bg-muted text-[11px] sm:text-sm">
          <tr className="*:px-1 *:py-3 *:font-semibold sm:*:px-4">
            <th scope="col" className="rounded-l-md text-left">Period</th>
            <th scope="col"><span className="max-[380px]:sr-only">Average</span><span aria-hidden="true" className="min-[380px]:hidden">Avg</span></th>
            <th scope="col"><span className="max-[380px]:sr-only">Lowest</span><span aria-hidden="true" className="min-[380px]:hidden">Low</span></th>
            <th scope="col"><span className="max-[380px]:sr-only">Highest</span><span aria-hidden="true" className="min-[380px]:hidden">High</span></th>
            <th scope="col" className="rounded-r-md"><span className="max-[380px]:sr-only">Readings</span><span aria-hidden="true" className="min-[380px]:hidden">Count</span></th>
          </tr>
        </thead>
        <tbody>
          {summaryRows(reports).map((report) => (
            <tr key={report.period} className="border-b *:px-1 *:py-4 sm:*:px-4">
              <th scope="row" className="text-left font-medium">
                {report.period}
                <span className="block font-normal text-muted-foreground sm:text-sm xl:ml-3 xl:inline">
                  {report.dates}
                </span>
              </th>
              {report.count === 0 ? (
                <td colSpan={3} className="text-center text-muted-foreground">No readings yet</td>
              ) : (
                <>
                  <td className="font-semibold">{report.average.toFixed(1)}</td>
                  <td>{report.lowest}</td>
                  <td>{report.highest}</td>
                </>
              )}
              <td>{report.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm text-muted-foreground">Glucose values in mg/dL</p>
    </section>
  )
}

export default ReportSummary
