import type { DashboardExamKind, DashboardExamPhase } from '@aros/shared/features/dashboard/types/dashboard.types'

export const DASHBOARD_PHASE_CLASS: Record<DashboardExamPhase, string> = {
  UPCOMING: 'bg-sky-50 text-sky-800 border-sky-200',
  ONGOING: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ENDING_SOON: 'bg-amber-50 text-amber-900 border-amber-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
}

export const DASHBOARD_KIND_DOT: Record<DashboardExamKind, string> = {
  ONLINE: 'bg-blue-500',
  OMR: 'bg-violet-500',
  PRACTICE: 'bg-emerald-500',
}
