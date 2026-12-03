import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Maximize2 } from 'lucide-react'

import { Button } from '../../../components/ui/Button'
import { ExamTimeWarningDialog } from '../../../components/common/ExamTimeWarningDialog'
import { useExamTimeWarning } from '../../../hooks/useExamTimeWarning'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { getApiErrorMessage } from '@aros/shared/api/apiError'
import { ROUTES } from '../../../routes/routes.config'
import { useAuthSession } from '../../auth/hooks/useAuthSession'
import { ExamTakePreview } from '../components/ExamTakePreview'
import { ExamTakeQuestionNav } from '../components/ExamTakeQuestionNav'
import { ExamTakeQuestionPanel } from '../components/ExamTakeQuestionPanel'
import { ExamTakeSubmitDialog } from '../components/ExamTakeSubmitDialog'
import { useFullscreen } from '../hooks/useFullscreen'
import { useSubmitExam, useTakeExam } from '../hooks/useExams'
import {
  clearExamTakeDraft,
  loadActiveExamTake,
  loadExamTakeDraft,
  saveExamTakeDraft,
} from '@aros/shared/features/exams/lib/examTakeDraft'
import type { TakeExamLocationState } from '@aros/shared/features/exams/types/studentExam.types'
import {
  answersToSubmitPayload,
  mapExamTakeError,
  type ExamTakeItem,
  type SubmissionResultItem,
} from '@aros/shared/features/exams/types/exam.types'

type Phase = 'answering' | 'preview'

/** Số lần tự thử lại tối đa (có backoff) sau khi hết giờ. Quá số này thì chờ có mạng / bấm "Thử nộp lại". */
const MAX_AUTO_RETRIES = 6

const OFFLINE_MESSAGE = 'Mất kết nối mạng. Bài làm đã được lưu trên máy.'
const OFFLINE_EXPIRED_MESSAGE =
  'Đã hết giờ và đang mất kết nối mạng. Bài làm đã được lưu trên máy và sẽ tự động nộp khi có mạng trở lại.'

function readTakeState(state: unknown): TakeExamLocationState | undefined {
  if (!state || typeof state !== 'object') return undefined
  const examId = (state as TakeExamLocationState).examId
  const classroomId = (state as TakeExamLocationState).classroomId
  if (typeof examId !== 'number' || !Number.isFinite(examId) || examId <= 0) return undefined
  if (typeof classroomId !== 'number' || !Number.isFinite(classroomId) || classroomId <= 0) {
    return undefined
  }
  return { examId, classroomId }
}

function hasAnswer(value: string | string[] | undefined) {
  if (value === undefined) return false
  if (Array.isArray(value)) return value.length > 0
  return value.length > 0
}

type SubmitErrorKind = 'retry' | 'auth' | 'final'

/**
 * retry : lỗi mạng / timeout / 5xx / 408 / 429 → giữ bài, thử lại sau.
 * auth  : 401 (refresh token thất bại) → giữ bài, để AuthSessionBridge xử lý đăng nhập lại.
 * final : server đã trả lời và từ chối (400/403/409...) → không thử lại.
 */
/** Server từ chối vì bài đã đóng. BE hiện trả 500 kèm message này nên phải nhận diện theo nội dung. */
const CLOSED_MESSAGE_PATTERN = /hết thời gian|hết hạn|hết giờ|đã nộp|đã kết thúc|đã đóng/i
/** Chỉ các mã này mới là lỗi tạm thời, đáng thử lại. 500 thường là lỗi nghiệp vụ nên KHÔNG retry. */
const RETRYABLE_STATUSES = [408, 429, 502, 503, 504]

function classifySubmitError(error: unknown): {
  kind: SubmitErrorKind
  status?: number
  closed: boolean
} {
  if (axios.isAxiosError(error)) {
    if (!error.response) return { kind: 'retry', closed: false }
    const status = error.response.status
    const data = error.response.data as { message?: unknown } | undefined
    const serverMessage = typeof data?.message === 'string' ? data.message : ''
    const closed = CLOSED_MESSAGE_PATTERN.test(serverMessage)

    if (status === 401) return { kind: 'auth', status, closed: false }
    if (closed) return { kind: 'final', status, closed: true }
    if (RETRYABLE_STATUSES.includes(status)) return { kind: 'retry', status, closed: false }
    return { kind: 'final', status, closed: false }
  }
  // Lỗi không phải axios (vd. body trả về thiếu field): server đã xử lý, không spam lại.
  return { kind: 'final', closed: false }
}

export function ExamTakePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { session } = useAuthSession()
  const userEmail = session?.email

  const locationTake = readTakeState(location.state)
  const activeTake = useMemo(
    () => (locationTake ? null : loadActiveExamTake(userEmail, 'exam')),
    [locationTake, userEmail],
  )
  const examId = locationTake?.examId ?? activeTake?.examId
  const classroomId = locationTake?.classroomId ?? activeTake?.classroomId

  const shellRef = useRef<HTMLElement | null>(null)
  const lockRef = useRef<HTMLDivElement | null>(null)
  const fullscreen = useFullscreen(shellRef)
  const draftRestoredRef = useRef(false)
  const [draftReady, setDraftReady] = useState(false)

  const [result, setResult] = useState<SubmissionResultItem | null>(null)
  const [submittedExam, setSubmittedExam] = useState<ExamTakeItem | null>(null)
  const [closedReason, setClosedReason] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Record<number, string | string[]>>({})
  const [flagged, setFlagged] = useState<Set<number>>(() => new Set())
  const [currentIndex, setCurrentIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('answering')
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  )
  const [now, setNow] = useState(() => Date.now())

  // Cờ điều khiển nộp bài (ref để không phụ thuộc vòng render)
  const autoSubmittedRef = useRef(false) // đã kích hoạt tự nộp khi hết giờ (chỉ 1 lần)
  const submittingRef = useRef(false) // single-flight: mỗi lúc chỉ 1 request nộp bài
  const finishedRef = useRef(false) // đã nộp xong hoặc bài đã đóng → không gọi nữa
  const attemptRef = useRef(0)
  const retryTimerRef = useRef<number | undefined>(undefined)
  const handleSubmitRef = useRef<(() => Promise<void>) | undefined>(undefined)
  const expiredRef = useRef(false)

  const takeQuery = useTakeExam(examId, classroomId, !result && !closedReason)
  const submitExam = useSubmitExam()
  const exam = submittedExam ?? takeQuery.data

  // Khôi phục bản nháp
  useEffect(() => {
    if (!exam || !classroomId || draftRestoredRef.current) return
    draftRestoredRef.current = true
    const draft = userEmail ? loadExamTakeDraft(userEmail, exam.examId, classroomId, 'exam') : null
    if (draft) {
      if (draft.versionCode && draft.versionCode !== exam.versionCode) {
        clearExamTakeDraft(userEmail, exam.examId, classroomId, 'exam')
      } else {
        setAnswers(draft.answers ?? {})
        setFlagged(new Set(draft.flagged ?? []))
        setCurrentIndex(
          Math.min(Math.max(draft.currentIndex ?? 0, 0), Math.max(exam.questions.length - 1, 0)),
        )
        setPhase(draft.phase === 'preview' ? 'preview' : 'answering')
      }
    }
    setDraftReady(true)
  }, [exam, userEmail, classroomId])

  // Lưu bản nháp liên tục (để mất mạng / reload vẫn không mất bài)
  useEffect(() => {
    if (!draftReady || !exam || !userEmail || !classroomId || result || closedReason) return
    saveExamTakeDraft(
      userEmail,
      {
        examId: exam.examId,
        classroomId,
        versionCode: exam.versionCode,
        answers,
        flagged: Array.from(flagged),
        currentIndex,
        phase,
        updatedAt: Date.now(),
      },
      'exam',
    )
  }, [draftReady, exam, userEmail, classroomId, answers, flagged, currentIndex, phase, result, closedReason])

  const deadline = useMemo(() => {
    if (!exam) return 0
    return new Date(exam.startTime).getTime() + exam.duration * 60 * 1000
  }, [exam])

  const secondsLeft = exam ? Math.max(0, Math.floor((deadline - now) / 1000)) : 0
  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const timeLimitedActive = Boolean(exam && exam.timeLimitEnabled !== false && !result)
  const expired = Boolean(exam && exam.timeLimitEnabled !== false && secondsLeft <= 0)
  expiredRef.current = expired
  const timeWarning = useExamTimeWarning(timeLimitedActive ? secondsLeft : null, timeLimitedActive)

  // Đồng hồ: dừng hẳn khi đã hết giờ (không còn re-render mỗi giây)
  useEffect(() => {
    if (result || !exam || exam.timeLimitEnabled === false || expired) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [result, exam, expired])

  useEffect(() => {
    if (result || closedReason) void fullscreen.exit()
  }, [result, closedReason, fullscreen])

  // Khóa thao tác (nav, đáp án, nút) khi hết giờ mà không cần sửa các component con
  useEffect(() => {
    const el = lockRef.current as (HTMLDivElement & { inert?: boolean }) | null
    if (el) el.inert = expired
  })

  // Theo dõi trạng thái mạng
  useEffect(() => {
    const goOnline = () => setIsOffline(false)
    const goOffline = () => setIsOffline(true)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => () => window.clearTimeout(retryTimerRef.current), [])

  const questionIds = useMemo(() => exam?.questions.map((q) => q.questionId) ?? [], [exam])
  const unansweredCount = useMemo(() => {
    if (!exam) return 0
    return exam.questions.filter((q) => !hasAnswer(answers[q.questionId])).length
  }, [exam, answers])

  function setSingleAnswer(questionId: number, label: string) {
    setAnswers((current) => ({ ...current, [questionId]: label }))
  }

  function toggleMultiAnswer(questionId: number, label: string) {
    setAnswers((current) => {
      const existing = Array.isArray(current[questionId]) ? (current[questionId] as string[]) : []
      const next = existing.includes(label)
        ? existing.filter((item) => item !== label)
        : [...existing, label]
      return { ...current, [questionId]: next }
    })
  }

  function clearAnswer(questionId: number) {
    setAnswers((current) => {
      const next = { ...current }
      delete next[questionId]
      return next
    })
  }

  function toggleFlag(questionId: number) {
    setFlagged((current) => {
      const next = new Set(current)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })
  }

  async function handleSubmit() {
    if (!exam || !classroomId || submittingRef.current || finishedRef.current) return

    // Đang offline: không bắn request, chờ sự kiện 'online'
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true)
      return
    }

    window.clearTimeout(retryTimerRef.current)
    submittingRef.current = true
    setSubmitError(null)

    try {
      const data = await submitExam.mutateAsync({
        examId: exam.examId,
        classroomId,
        versionCode: exam.versionCode,
        answers: answersToSubmitPayload(answers),
      })
      finishedRef.current = true
      attemptRef.current = 0
      clearExamTakeDraft(userEmail, exam.examId, classroomId, 'exam')
      setSubmittedExam(exam)
      setResult(data)
      setSubmitDialogOpen(false)
      void navigate(ROUTES.student.takeExam, { replace: true, state: null })
    } catch (error) {
      const { kind, status, closed } = classifySubmitError(error)
      setSubmitDialogOpen(false) // để người dùng thấy thông báo lỗi

      if (kind === 'retry') {
        if (expiredRef.current && attemptRef.current < MAX_AUTO_RETRIES) {
          const delay = Math.min(30_000, 2000 * 2 ** attemptRef.current)
          attemptRef.current += 1
          retryTimerRef.current = window.setTimeout(() => void handleSubmitRef.current?.(), delay)
          setSubmitError(
            'Chưa kết nối được máy chủ. Bài làm đã được lưu trên máy, hệ thống sẽ tự thử nộp lại.',
          )
        } else if (expiredRef.current) {
          setSubmitError(
            'Chưa nộp được bài. Bài làm đã được lưu trên máy, hãy kiểm tra mạng rồi bấm "Thử nộp lại".',
          )
        } else {
          setSubmitError('Không thể kết nối máy chủ. Vui lòng kiểm tra mạng rồi nộp lại.')
        }
      } else if (kind === 'auth') {
        setSubmitError('Phiên đăng nhập đã hết hạn. Bài làm vẫn được lưu trên máy.')
      } else {
        const message = mapExamTakeError(getApiErrorMessage(error, 'Không thể nộp bài'))
        if (closed || expiredRef.current || status === 409) {
          // Server đã trả lời (hết hạn / đã nộp...) → kết thúc, không gọi lại
          finishedRef.current = true
          clearExamTakeDraft(userEmail, exam.examId, classroomId, 'exam')
          setClosedReason(message)
        } else {
          setSubmitError(message)
        }
      }
    } finally {
      submittingRef.current = false
    }
  }
  handleSubmitRef.current = handleSubmit

  function retryNow() {
    window.clearTimeout(retryTimerRef.current)
    attemptRef.current = 0
    void handleSubmit()
  }

  // Hết giờ → tự nộp đúng 1 lần. Không đưa isPending vào deps, không reset cờ khi lỗi.
  // Phải đợi draftReady để không nộp bài trống trước khi bản nháp được khôi phục.
  useEffect(() => {
    if (!expired || !draftReady || result || closedReason || autoSubmittedRef.current) return
    autoSubmittedRef.current = true
    void handleSubmitRef.current?.()
  }, [expired, draftReady, result, closedReason])

  // Có mạng lại → thử nộp ngay 1 lần (kể cả đã quá ân hạn)
  useEffect(() => {
    const onOnline = () => {
      if (!expired || !draftReady || result || closedReason) return
      window.clearTimeout(retryTimerRef.current)
      attemptRef.current = 0
      void handleSubmitRef.current?.()
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [expired, draftReady, result, closedReason])

  if (result && exam) {
    const scoreVisible = result.scoreVisible !== false && exam.showScoreToStudent !== false
    return (
      <section className="mx-auto max-w-lg space-y-5 py-8">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">Nộp bài</p>
          <h1 className="mt-2 text-xl font-semibold text-slate-900">Nộp bài thành công</h1>
          <p className="mt-1 text-sm text-slate-600">{exam.title}</p>
          {scoreVisible ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-white px-4 py-5">
              <p className="text-sm text-slate-600">Đây là điểm số của bạn</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
                {result.totalScore?.toFixed(2)}/{result.maxScore?.toFixed(2)}
              </p>
              {result.correctQuestions != null && result.totalQuestions != null ? (
                <p className="mt-2 text-sm text-slate-500">
                  Đúng {result.correctQuestions}/{result.totalQuestions} câu
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-6 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm text-slate-600">
              Bài làm của bạn đã được ghi nhận.
            </p>
          )}
        </div>
        <Link to={ROUTES.student.exams} className="block">
          <Button variant="secondary" className="w-full">
            Quay lại bài thi
          </Button>
        </Link>
      </section>
    )
  }

  // Trạng thái kết thúc: server đã từ chối (hết hạn / đã nộp) → thoát khỏi màn hình làm bài
  if (closedReason) {
    return (
      <section className="mx-auto max-w-lg space-y-4 py-10">
        <EmptyState title="Bài thi đã kết thúc" description={closedReason} />
        <Link to={ROUTES.student.exams} className="block">
          <Button variant="secondary" className="w-full">
            Quay lại bài thi
          </Button>
        </Link>
      </section>
    )
  }

  if (examId === undefined || classroomId === undefined) {
    return (
      <section className="mx-auto max-w-lg py-10">
        <EmptyState
          title="Chưa chọn bài thi"
          description="Vào làm bài từ danh sách bài thi theo lớp. Không mở trang này trực tiếp bằng URL."
          action={
            <Link to={ROUTES.student.exams}>
              <Button variant="secondary">Về danh sách bài thi</Button>
            </Link>
          }
        />
      </section>
    )
  }

  if (takeQuery.isLoading) {
    return (
      <section className="mx-auto max-w-lg py-10">
        <Spinner label="Đang tải bài thi..." />
      </section>
    )
  }

  if (takeQuery.isError) {
    const message = mapExamTakeError(getApiErrorMessage(takeQuery.error, 'Không thể vào làm bài'))
    return (
      <section className="mx-auto max-w-lg space-y-4 py-10">
        <EmptyState title="Không thể vào làm bài" description={message} />
        <Link to={ROUTES.student.exams} className="block">
          <Button variant="secondary" className="w-full">
            Quay lại bài thi
          </Button>
        </Link>
      </section>
    )
  }

  if (!exam) {
    return (
      <section className="mx-auto max-w-lg py-10">
        <EmptyState title="Không thể vào làm bài" description="Không tải được dữ liệu bài thi." />
      </section>
    )
  }

  const timeLimited = exam.timeLimitEnabled !== false
  const canSubmit = !submitExam.isPending && (!timeLimited || !expired)
  const currentQuestion = exam.questions[currentIndex]

  const bannerMessage = isOffline ? (expired ? OFFLINE_EXPIRED_MESSAGE : OFFLINE_MESSAGE) : submitError
  const showRetryButton = expired && !isOffline && !submitExam.isPending && Boolean(submitError)

  return (
    <section ref={shellRef} className="fixed inset-0 z-[70] flex flex-col bg-white text-slate-900">
      <ExamTimeWarningDialog
        open={timeWarning.open}
        secondsLeft={timeWarning.secondsLeft}
        onDismiss={timeWarning.dismiss}
      />

      {!fullscreen.isFullscreen && !expired ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-white">
          <Maximize2 className="h-10 w-10 text-blue-300" strokeWidth={1.5} />
          <div className="max-w-md space-y-2">
            <h1 className="text-xl font-semibold">Bắt buộc toàn màn hình</h1>
            <p className="text-sm text-slate-300">
              Để làm bài <span className="font-medium text-white">{exam.title}</span>, bạn cần bật chế độ
              toàn màn hình. Nếu thoát giữa chừng, hệ thống sẽ yêu cầu bật lại.
            </p>
            {fullscreen.error ? <p className="text-sm text-red-300">{fullscreen.error}</p> : null}
          </div>
          <Button type="button" className="h-11 min-w-48 px-6" onClick={() => void fullscreen.enter()}>
            Vào toàn màn hình để làm bài
          </Button>
        </div>
      ) : (
        <>
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-blue-600">Làm bài</p>
              <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">{exam.title}</h1>
              <p className="text-xs text-slate-500">Mã đề {exam.versionCode}</p>
            </div>
            {timeLimited ? (
              <div
                className={`rounded-xl border px-4 py-2 text-center ${
                  secondsLeft <= 30
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <p
                  className={`text-[11px] uppercase tracking-wider ${
                    secondsLeft <= 30 ? 'text-red-500' : 'text-slate-500'
                  }`}
                >
                  Thời gian còn
                </p>
                <p className="text-lg font-semibold tabular-nums">
                  {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                </p>
              </div>
            ) : (
              <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                Không giới hạn giờ
              </span>
            )}
          </header>

          {bannerMessage ? (
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 sm:px-6">
              <p>{bannerMessage}</p>
              {showRetryButton ? (
                <Button type="button" variant="secondary" className="h-8 shrink-0 px-3 text-xs" onClick={retryNow}>
                  Thử nộp lại
                </Button>
              ) : null}
            </div>
          ) : expired ? (
            <p className="shrink-0 border-b border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-700 sm:px-6">
              Đã hết giờ. Đang nộp bài của bạn, vui lòng không đóng trang.
            </p>
          ) : null}

          <div
            ref={lockRef}
            aria-disabled={expired}
            className={`flex min-h-0 flex-1 flex-col lg:flex-row ${expired ? 'opacity-60' : ''}`}
          >
            <div className="max-h-40 shrink-0 overflow-hidden border-b border-slate-200 lg:max-h-none lg:h-full lg:border-b-0">
              <ExamTakeQuestionNav
                total={exam.questions.length}
                currentIndex={currentIndex}
                answers={answers}
                flagged={flagged}
                questionIds={questionIds}
                onSelect={(index) => {
                  setCurrentIndex(index)
                  setPhase('answering')
                }}
              />
            </div>

            {phase === 'answering' && currentQuestion ? (
              <ExamTakeQuestionPanel
                index={currentIndex}
                total={exam.questions.length}
                question={currentQuestion}
                answer={answers[currentQuestion.questionId]}
                flagged={flagged.has(currentQuestion.questionId)}
                onSingleAnswer={(label) => setSingleAnswer(currentQuestion.questionId, label)}
                onToggleMulti={(label) => toggleMultiAnswer(currentQuestion.questionId, label)}
                onClear={() => clearAnswer(currentQuestion.questionId)}
                onToggleFlag={() => toggleFlag(currentQuestion.questionId)}
                onPrev={() => setCurrentIndex((value) => Math.max(0, value - 1))}
                onNext={() =>
                  setCurrentIndex((value) => Math.min(exam.questions.length - 1, value + 1))
                }
                onFinish={() => setPhase('preview')}
              />
            ) : (
              <ExamTakePreview
                questions={exam.questions}
                answers={answers}
                flagged={flagged}
                onEdit={(index) => {
                  setCurrentIndex(index)
                  setPhase('answering')
                }}
                onSubmitClick={() => setSubmitDialogOpen(true)}
                canSubmit={canSubmit}
                isSubmitting={submitExam.isPending}
                submitLabel={timeLimited && expired ? 'Hết giờ' : 'Nộp bài'}
              />
            )}
          </div>

          <ExamTakeSubmitDialog
            open={submitDialogOpen && !expired}
            unansweredCount={unansweredCount}
            isSubmitting={submitExam.isPending}
            onClose={() => setSubmitDialogOpen(false)}
            onConfirm={() => void handleSubmit()}
          />
        </>
      )}
    </section>
  )
}
