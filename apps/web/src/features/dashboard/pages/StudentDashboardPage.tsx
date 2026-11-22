import { useMemo, useState } from 'react'

import { Button } from '../../../components/ui/Button'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Spinner } from '../../../components/ui/Spinner'
import { getApiErrorMessage } from '@aros/shared/api/apiError'
import { DashboardCalendar } from '../components/DashboardCalendar'
import { DashboardDayDetailPanel } from '../components/DashboardDayDetailPanel'
import { DashboardStatCards } from '../components/DashboardStatCards'
import { useStudentDashboard } from '../hooks/useStudentDashboard'
import {
  resolveStudentCalendarEventPath,
  resolveStudentCalendarEventState,
} from '../lib/studentDashboardLinks'
import {
  getDashboardRangeForAnchor,
  toDateKey,
} from '@aros/shared/features/dashboard/types/dashboard.types'
import { mapStudentStatsToCards } from '@aros/shared/features/dashboard/types/studentDashboard.types'

export function StudentDashboardPage() {
  const [anchor, setAnchor] = useState(() => new Date())
  const todayKey = useMemo(() => toDateKey(new Date()), [])
  const [selectedKey, setSelectedKey] = useState(todayKey)

  const range = useMemo(() => getDashboardRangeForAnchor(anchor), [anchor])
  const dashboardQuery = useStudentDashboard(range)

  const statsCards = useMemo(
    () => (dashboardQuery.data ? mapStudentStatsToCards(dashboardQuery.data.stats) : []),
    [dashboardQuery.data],
  )

  return (
    <section className="space-y-5">
      <header className="space-y-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-blue-600">Học sinh</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Bảng điều khiển
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Lịch thi theo ngày và kết quả gần đây.
          </p>
        </div>

        {dashboardQuery.isLoading ? <Spinner label="Đang tải bảng điều khiển..." /> : null}

        {dashboardQuery.isError ? (
          <ErrorState
            message={getApiErrorMessage(dashboardQuery.error, 'Không thể tải bảng điều khiển')}
            action={
              <Button variant="secondary" onClick={() => void dashboardQuery.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : null}

        {dashboardQuery.isSuccess ? <DashboardStatCards items={statsCards} /> : null}
      </header>

      {dashboardQuery.isSuccess ? (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <DashboardCalendar
              events={dashboardQuery.data.calendarEvents}
              todayKey={todayKey}
              selectedKey={selectedKey}
              onSelectedKeyChange={setSelectedKey}
              anchor={anchor}
              onAnchorChange={setAnchor}
              isFetching={dashboardQuery.isFetching && !dashboardQuery.isLoading}
            />
          </div>
          <div className="xl:col-span-4">
            <DashboardDayDetailPanel
              selectedKey={selectedKey}
              events={dashboardQuery.data.calendarEvents}
              resolveEventPath={resolveStudentCalendarEventPath}
              resolveEventState={resolveStudentCalendarEventState}
              footerTitle="Kết quả gần đây"
              footerItems={dashboardQuery.data.recentResults}
              footerDotClassName="text-emerald-500"
            />
          </div>
        </div>
      ) : null}
    </section>
  )
}
