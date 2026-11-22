import { ArrowRight, FileScan, Layers, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { getApiErrorMessage } from '@aros/shared/api/apiError'
import { sortByNewest } from '@aros/shared/utils/sortByNewest'
import { omrSessionsPath, ROUTES } from '../../../routes/routes.config'
import { useExamVersionsMany, useExams } from '../../exams/hooks/useExams'
import { OmrAnswerSheetDownloadLink } from '../components/OmrAnswerSheetDownloadLink'
import type { OmrExamCard } from '@aros/shared/features/omr/types/omr.types'

const FETCH_SIZE = 100

export function OmrExamListPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const examsQuery = useExams({ page: 0, size: FETCH_SIZE, purpose: 'EXAM' })
  const omrExams = useMemo(
    () => sortByNewest((examsQuery.data?.items ?? []).filter((exam) => exam.examMode === 'OMR_PAPER')),
    [examsQuery.data?.items],
  )
  const versionQueries = useExamVersionsMany(omrExams.map((exam) => exam.id))

  const cards: OmrExamCard[] = useMemo(
    () =>
      omrExams.map((exam, index) => ({
        id: exam.id,
        title: exam.title,
        subjectName: exam.subjectName ?? '',
        versionCodes: versionQueries[index]?.data ?? exam.versionCodes ?? [],
        classroomCount: exam.classroomIds?.length ?? 0,
        totalQuestions: exam.totalQuestions ?? 0,
        status: exam.status,
      })),
    [omrExams, versionQueries],
  )

  const filteredCards = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()
    if (!keyword) return cards
    return cards.filter(
      (exam) =>
        exam.title.toLowerCase().includes(keyword) ||
        exam.subjectName.toLowerCase().includes(keyword),
    )
  }, [cards, searchQuery])

  const hasSearch = searchQuery.trim() !== ''

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Chấm OMR</h1>
          <p className="text-sm text-slate-500">
            Chọn đề OMR → chọn lớp đã giao → tạo phiên chấm → tải phiếu trả lời.
          </p>
        </div>
        <OmrAnswerSheetDownloadLink className="w-full shrink-0 sm:w-auto" />
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchQuery}
            placeholder="Tìm kiếm theo tên đề thi..."
            className="pl-9"
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
      </div>

      {examsQuery.isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : examsQuery.isError ? (
        <ErrorState
          title="Không tải được đề OMR"
          message={getApiErrorMessage(examsQuery.error)}
          action={
            <Button variant="secondary" onClick={() => void examsQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : cards.length === 0 ? (
        <EmptyState
          title="Chưa có đề OMR"
          description="Tạo đề với hình thức OMR / Giấy trong Quản lý bài thi trước."
          action={
            <Link
              to={ROUTES.teacher.examsOmr}
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Đi tới Đề OMR
            </Link>
          }
        />
      ) : filteredCards.length === 0 ? (
        <EmptyState
          title="Không có đề phù hợp"
          description="Thử đổi từ khóa tìm kiếm."
          action={
            hasSearch ? (
              <Button variant="secondary" onClick={() => setSearchQuery('')}>
                Xóa tìm kiếm
              </Button>
            ) : null
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCards.map((exam) => {
            const ready = exam.versionCodes.length > 0 && exam.classroomCount > 0
            return (
              <li
                key={exam.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-slate-900">{exam.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500">{exam.subjectName}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-violet-50 px-2 py-1 text-xs font-medium text-violet-700">
                    OMR
                  </span>
                </div>

                <dl className="mb-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <dt className="text-xs text-slate-400">Câu hỏi</dt>
                    <dd className="font-medium text-slate-800">{exam.totalQuestions}</dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <dt className="text-xs text-slate-400">Lớp gán</dt>
                    <dd className="font-medium text-slate-800">{exam.classroomCount}</dd>
                  </div>
                  <div className="col-span-2 rounded-xl bg-slate-50 px-3 py-2">
                    <dt className="mb-1 flex items-center gap-1 text-xs text-slate-400">
                      <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Mã đề
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {exam.versionCodes.length === 0 ? (
                        <span className="text-slate-500">Chưa tạo mã đề</span>
                      ) : (
                        exam.versionCodes.map((code) => (
                          <span
                            key={code}
                            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700"
                          >
                            {code}
                          </span>
                        ))
                      )}
                    </dd>
                  </div>
                </dl>

                {!ready ? (
                  <p className="mb-3 text-xs text-amber-700">
                    Cần có mã đề và ít nhất một lớp trước khi mở phiên chấm.
                  </p>
                ) : null}

                <Link
                  to={omrSessionsPath(exam.id)}
                  className={`mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
                    ready
                      ? 'bg-linear-to-r from-blue-600 to-emerald-600 text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-emerald-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileScan className="h-4 w-4" strokeWidth={1.75} />
                  Phiên chấm
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
