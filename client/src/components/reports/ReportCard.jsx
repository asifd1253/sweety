import { ArrowRight, Plus } from 'lucide-react'
import { formatAverage, readingCount, reportRange } from '../../utils/formatters.js'

export default function ReportCard({ title, icon: Icon, empty, report, onAction }) {
  const hasData = report.count > 0
  return (
    <article className="flex min-w-0 flex-col rounded-card border bg-surface px-5 pt-5 pb-2 shadow-xs md:px-4 lg:px-5 xl:px-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-primary-subtle text-primary">
          <Icon size={21} aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-card tracking-tight">{title}</h3>
          <p className="text-sm text-secondary">{reportRange(report)}</p>
        </div>
      </div>
      {hasData ? (
        <>
          <div className="mt-5 mb-4">
            <p className="mb-1 text-sm text-secondary">Average glucose</p>
            <p className="text-value text-primary tabular-nums">
              {formatAverage(report.average)} <span className="text-base font-medium tracking-normal text-secondary">mg/dl</span>
            </p>
          </div>
          <dl className="mb-4 grid grid-cols-2 divide-x">
            {['Highest', 'Lowest'].map(metric => (
              <div key={metric} className="last:pl-4 lg:last:pl-6">
                <dt className="text-sm text-secondary">{metric}</dt>
                <dd className="text-lg font-semibold tabular-nums">{report[metric.toLowerCase()] ?? '—'} <span className="text-xs font-medium text-secondary">mg/dl</span></dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="max-w-64 py-7 text-pretty text-secondary">{empty}</p>
      )}
      {(hasData || onAction) && (
        <div className="mt-auto flex min-h-13 flex-wrap items-center justify-between gap-x-2 border-t pt-1 text-sm">
          {hasData && <span className="font-medium text-secondary">{readingCount(report.count)}</span>}
          {onAction && (
            <button type="button" onClick={onAction}
              className="flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">
              {hasData ? <>View readings <ArrowRight className="md:max-lg:hidden" size={16} aria-hidden="true" /></>
                : <><Plus size={17} aria-hidden="true" /> Add reading</>}
            </button>
          )}
        </div>
      )}
    </article>
  )
}
