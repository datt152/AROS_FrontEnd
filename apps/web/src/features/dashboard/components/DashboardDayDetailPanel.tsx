import { CircleDot } from 'lucide-react'
import { Link } from 'react-router-dom'

import { DASHBOARD_PHASE_CLASS } from './dashboardStyles'
import { resolveCalendarEventPath } from '../lib/dashboardLinks'
import type {
  DashboardActivityItem,
  DashboardCalendarEvent,
} from '@aros/shared/features/dashboard/types/dashboard.types'
import {
  DASHBOARD_KIND_LABEL,
  DASHBOARD_PHASE_LABEL,
} from '@aros/shared/features/dashboard/types/dashboard.types'

type DashboardDayDetailPanelProps = {
  selectedKey: string
  events: DashboardCalendarEvent[]
  resolveEventPath?: (event: DashboardCalendarEvent) => string
  resolveEventState?: (event: DashboardCalendarEvent) => unknown
  /** Hoạt động / kết quả gần đây (tuỳ chọn) */
  footerTitle?: string
  footerItems?: DashboardActivityItem[]
  footerDotClassName?: string
}

function formatSelectedDate(dateKey: string) {
  const [year, month, day] = dateKey.split('-')
  if (!year || !month || !day) return dateKey
  return `${day}/${month}/${year}`
}

function formatActivityTime(iso: string) {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function DashboardDayDetailPanel({
  selectedKey,
  events,
  resolveEventPath = resolveCalendarEventPath,
  resolveEventState,
  footerTitle,
  footerItems = [],
  footerDotClassName = 'text-blue-500',
}: DashboardDayDetailPanelProps) {
  const dayEvents = events.filter((event) => event.date === selectedKey)
  const isEmpty = dayEvents.length === 0

  return (
    <section className="flex h-auto flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Chi tiết ngày</h2>
          <p className="mt-0.5 text-xs text-slate-500">{formatSelectedDate(selectedKey)}</p>
        </div>
        <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
          {dayEvents.length} sự kiện
        </span>
      </div>

      <div
        className={`mt-3 min-h-[8.5rem] max-h-[28rem] overflow-y-auto overscroll-contain ${
          isEmpty ? 'flex items-center justify-center' : ''
        }`}
      >
        {isEmpty ? (
          <p className="text-center text-sm text-slate-400">Không có kỳ thi trong ngày này.</p>
        ) : (
          <ul className="space-y-2">
            {dayEvents.map((event) => (
              <li key={event.id}>
                <Link
                  to={resolveEventPath(event)}
                  state={resolveEventState?.(event)}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 transition hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{event.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {DASHBOARD_KIND_LABEL[event.kind]} · {event.subjectName}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${DASHBOARD_PHASE_CLASS[event.phase]}`}
                  >
                    {DASHBOARD_PHASE_LABEL[event.phase]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {footerTitle && footerItems.length > 0 ? (
        <div className="mt-3 max-h-36 shrink-0 overflow-y-auto border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {footerTitle}
          </h3>
          <ul className="mt-2 space-y-3">
            {footerItems.map((item) => (
              <li key={item.id} className="flex gap-2.5">
                <CircleDot
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${footerDotClassName}`}
                  strokeWidth={2}
                />
                <div className="min-w-0">
                  <p className="text-sm text-slate-800">{item.message}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {formatActivityTime(item.occurredAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
