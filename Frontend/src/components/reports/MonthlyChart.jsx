import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { shortDate } from '@/lib/readingDates'

function MonthlyChart({ trend, summary }) {
  const endDate = new Date(summary.endDate).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  })

  return (
    <section className="py-7 sm:py-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight">Monthly trend</h2>
          <p className="mt-1 text-sm text-muted-foreground">{shortDate(summary.startDate)} – {endDate} · mg/dL</p>
        </div>
        <div className="flex items-center gap-5 text-xs text-foreground/75 sm:text-sm">
          <span className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-600" /> Daily average
          </span>
          <span className="flex items-center gap-2">
            <span className="w-5 border-t-2 border-dashed border-neutral-400" /> Month-to-date average
          </span>
        </div>
      </div>

      <div className="mt-6 h-52 text-xs sm:h-60">
        {summary.count === 0 ? (
          <p className="grid h-full place-items-center rounded-lg bg-sidebar text-sm text-muted-foreground">
            No readings from the start of this month to the selected date.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 18, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--trend)" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="var(--trend)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
              <XAxis tick={{ fill: 'var(--muted-foreground)' }}
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tickMargin={9}
                interval="preserveStartEnd"
                minTickGap={12}
                padding={{ left: 10, right: 2 }}
                tickFormatter={shortDate}
              />
              <YAxis tick={{ fill: 'var(--muted-foreground)' }} domain={['auto', 'auto']} allowDecimals={false} width={36} tickLine={false} axisLine={false} />
              <ReferenceLine y={summary.average} stroke="var(--muted-foreground)" strokeDasharray="6 5" />
              <Tooltip
                contentStyle={{ background: 'var(--popover)', borderColor: 'var(--border)', borderRadius: 8 }}
                labelFormatter={shortDate} formatter={(value) => [value.toFixed(1) + ' mg/dL', 'Daily average']} />
              <Area
                dataKey="average"
                type="linear"
                fill="url(#trendFill)"
                stroke="var(--trend)"
                strokeWidth={2}
                dot={{ r: 3.5, fill: 'var(--background)' }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

export default MonthlyChart
