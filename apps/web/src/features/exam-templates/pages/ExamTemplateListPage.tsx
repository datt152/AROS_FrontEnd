import { Library, Plus, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import {
  Table,
  TableBody,
  TableCol,
  TableColGroup,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/Table'
import { getApiErrorMessage } from '@aros/shared/api/apiError'
import { sortByNewest } from '@aros/shared/utils/sortByNewest'
import { useQuestions } from '../../questions/hooks/useQuestions'
import { useTopics } from '../../questions/hooks/useTopics'
import { useSubjects } from '../../subjects/hooks/useSubjects'
import { ExamTemplateForm } from '../components/ExamTemplateForm'
import { ExamTemplateCard, ExamTemplateTableRow } from '../components/ExamTemplateItem'
import {
  useCreateExamTemplate,
  useDeleteExamTemplate,
  useExamTemplate,
  useExamTemplates,
  useUpdateExamTemplate,
} from '../hooks/useExamTemplates'
import type { ExamTemplateFormValues, ExamTemplateItem } from '../types/examTemplate.types'

type ModalMode = 'create' | 'edit' | null

const PAGE_SIZE = 10
const FETCH_SIZE = 100

export function ExamTemplateListPage() {
  const subjectsQuery = useSubjects()
  const createTemplate = useCreateExamTemplate()
  const updateTemplate = useUpdateExamTemplate()
  const deleteTemplate = useDeleteExamTemplate()

  const [subjectFilter, setSubjectFilter] = useState<number | ''>('')
  const [omrFilter, setOmrFilter] = useState<'all' | 'omr' | 'online'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(0)

  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formSubjectId, setFormSubjectId] = useState<number | undefined>(undefined)
  const [formError, setFormError] = useState<string | null>(null)

  const [deletingTemplate, setDeletingTemplate] = useState<ExamTemplateItem | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // BE chưa sort theo ngày tạo → lấy cả lô, sort mới nhất rồi phân trang ở client.
  const templatesQuery = useExamTemplates({
    subjectId: subjectFilter === '' ? undefined : subjectFilter,
    isOmr: omrFilter === 'all' ? undefined : omrFilter === 'omr',
    page: 0,
    size: FETCH_SIZE,
  })

  const detailQuery = useExamTemplate(editingId ?? undefined)

  const questionsSubjectId = formSubjectId ?? detailQuery.data?.subjectId
  const questionsQuery = useQuestions(
    questionsSubjectId && questionsSubjectId > 0
      ? { subjectId: questionsSubjectId, page: 0, size: 500 }
      : undefined,
  )
  const topicsQuery = useTopics(
    questionsSubjectId && questionsSubjectId > 0
      ? { subjectId: questionsSubjectId, page: 0, size: 100 }
      : undefined,
  )

  const subjects = subjectsQuery.data?.items ?? []
  const subjectOptions = useMemo(
    () => subjects.map((item) => ({ id: item.id, subjectName: item.subjectName })),
    [subjects],
  )
  const questionOptions = useMemo(
    () =>
      (questionsQuery.data?.items ?? []).map((item) => ({
        questionId: item.questionId,
        content: item.content,
        type: item.type,
        subjectId: item.subjectId,
        topicId: item.topicId ?? null,
        difficulty: item.difficulty ?? undefined,
        optionCount: item.options?.length ?? 0,
      })),
    [questionsQuery.data?.items],
  )
  const topicOptions = useMemo(
    () =>
      (topicsQuery.data?.items ?? []).map((item) => ({
        id: item.id,
        name: item.name,
        questionCount: item.questionCount ?? 0,
      })),
    [topicsQuery.data?.items],
  )

  const templates = templatesQuery.data?.items
  const filteredTemplates = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()
    const list = templates ?? []
    return sortByNewest(
      keyword ? list.filter((item) => item.title.toLowerCase().includes(keyword)) : list,
    )
  }, [templates, searchQuery])

  const totalElements = filteredTemplates.length
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pagedTemplates = filteredTemplates.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  )
  const isFormSubmitting = createTemplate.isPending || updateTemplate.isPending

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  function openCreate() {
    setFormError(null)
    setEditingId(null)
    setFormSubjectId(undefined)
    setModalMode('create')
  }

  function openEdit(template: ExamTemplateItem) {
    setFormError(null)
    setEditingId(template.id)
    setFormSubjectId(template.subjectId)
    setModalMode('edit')
  }

  function closeModal() {
    if (isFormSubmitting) return
    setModalMode(null)
    setEditingId(null)
    setFormError(null)
    setFormSubjectId(undefined)
  }

  async function handleSubmit(values: ExamTemplateFormValues) {
    setFormError(null)
    const isOmr = Boolean(values.isOmr)
    const payload = {
      title: values.title.trim(),
      subjectId: Number(values.subjectId),
      questionIds: values.questionIds,
      isOmr,
    }

    try {
      if (modalMode === 'create') {
        let created
        if (values.selectionMode === 'BY_TOPIC') {
          const topicEntries = Object.entries(values.topicCounts)
            .map(([topicId, count]) => ({
              topicId: Number(topicId),
              count: typeof count === 'number' ? count : 0,
            }))
            .filter((entry) => entry.topicId > 0 && entry.count > 0)
          const totalQuestions = topicEntries.reduce((sum, entry) => sum + entry.count, 0)
          if (totalQuestions < 1) {
            setFormError('Nhập số câu cho ít nhất một chủ đề')
            return
          }
          // Trần theo ngân hàng đã load (OMR thì chỉ đếm câu SINGLE ≤ 4 đáp án)
          const bankSize = questionOptions.filter((question) => {
            if (question.subjectId !== payload.subjectId) return false
            if (!isOmr) return true
            if (question.type !== 'SINGLE_CHOICE') return false
            const optionCount = question.optionCount ?? 0
            return optionCount > 0 && optionCount <= 4
          }).length
          if (bankSize > 0 && totalQuestions > bankSize) {
            setFormError(
              isOmr
                ? `Môn chỉ có ${bankSize} câu phù hợp OMR, không thể random ${totalQuestions} câu`
                : `Môn chỉ có ${bankSize} câu trong ngân hàng, không thể random ${totalQuestions} câu`,
            )
            return
          }
          const topicSelections = topicEntries.map((entry) => ({
            topicId: entry.topicId,
            count: entry.count,
          }))
          const createPayload = {
            title: payload.title,
            subjectId: payload.subjectId,
            selectionMode: 'BY_TOPIC' as const,
            topicSelections,
            isOmr,
          }
          // Random đúng từng topic qua create BY_TOPIC (pickQuestionsByTopic), không cộng dồn sang /generate
          created = await createTemplate.mutateAsync(createPayload)
          setToast(
            `Đã tạo template ${isOmr ? 'OMR' : 'Online'} (${created.totalQuestions || created.questionIds.length} câu)`,
          )
        } else {
          created = await createTemplate.mutateAsync(payload)
          setToast(isOmr ? 'Đã tạo template OMR' : 'Đã tạo template')
        }
        // 3A: mở panel chi tiết template vừa tạo
        setFormError(null)
        setEditingId(created.id)
        setFormSubjectId(created.subjectId)
        setModalMode('edit')
      } else if (editingId) {
        await updateTemplate.mutateAsync({ id: editingId, payload })
        setToast('Đã lưu template')
        closeModal()
      }
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Không thể lưu template'))
    }
  }

  async function confirmDelete() {
    if (!deletingTemplate) return
    setDeleteError(null)
    try {
      await deleteTemplate.mutateAsync(deletingTemplate.id)
      setDeletingTemplate(null)
      setToast('Đã xóa template')
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, 'Không thể xóa template'))
    }
  }

  const selectClassName =
    'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100'

  const editingInitial =
    modalMode === 'edit' && detailQuery.data
      ? detailQuery.data
      : modalMode === 'edit' && editingId
        ? templates?.find((item) => item.id === editingId)
        : undefined

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-blue-600">Thư viện đề</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Thư viện đề</h1>
        </div>
        <Button onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" strokeWidth={2} />
          Tạo đề mẫu
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchQuery}
            placeholder="Tìm theo tiêu đề..."
            className="pl-9"
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(event) => {
            setSubjectFilter(event.target.value === '' ? '' : Number(event.target.value))
            setPage(0)
          }}
          className={`${selectClassName} w-full lg:w-52`}
        >
          <option value="">Tất cả môn</option>
          {subjectOptions.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.subjectName}
            </option>
          ))}
        </select>
        <select
          value={omrFilter}
          onChange={(event) => {
            setOmrFilter(event.target.value as 'all' | 'omr' | 'online')
            setPage(0)
          }}
          className={`${selectClassName} w-full lg:w-44`}
        >
          <option value="all">Tất cả hình thức</option>
          <option value="omr">Chỉ OMR</option>
          <option value="online">Chỉ Online</option>
        </select>
      </div>

      {templatesQuery.isLoading ? <Spinner label="Đang tải thư viện đề..." /> : null}
      {templatesQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(templatesQuery.error, 'Không thể tải thư viện đề')}
          action={
            <Button variant="secondary" onClick={() => void templatesQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : null}

      {templatesQuery.isSuccess && filteredTemplates.length === 0 ? (
        <EmptyState
          title="Chưa có template"
          description="Tạo mới với tiêu đề, môn và câu hỏi."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" strokeWidth={2} />
              Tạo đề mẫu
            </Button>
          }
        />
      ) : null}

      {templatesQuery.isSuccess && filteredTemplates.length > 0 ? (
        <>
          <div className="space-y-3 md:hidden">
            {pagedTemplates.map((template) => (
              <ExamTemplateCard
                key={template.id}
                template={template}
                onEdit={openEdit}
                onDelete={(item) => {
                  setDeleteError(null)
                  setDeletingTemplate(item)
                }}
              />
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <Table>
              <TableColGroup>
                <TableCol />
                <TableCol width="5rem" />
                <TableCol width="8rem" />
                <TableCol width="7rem" />
              </TableColGroup>
              <TableHeader>
                <TableRow className="border-b-0 hover:bg-transparent">
                  <TableHead>Tiêu đề</TableHead>
                  <TableHead>Câu</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedTemplates.map((template) => (
                  <ExamTemplateTableRow
                    key={template.id}
                    template={template}
                    onEdit={openEdit}
                    onDelete={(item) => {
                      setDeleteError(null)
                      setDeletingTemplate(item)
                    }}
                  />
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-500">
              <p>
                Trang {currentPage + 1} / {totalPages} · {totalElements} template
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  className="h-9"
                  disabled={currentPage === 0}
                  onClick={() => setPage(Math.max(0, currentPage - 1))}
                >
                  Trước
                </Button>
                <Button
                  variant="secondary"
                  className="h-9"
                  disabled={currentPage >= totalPages - 1}
                  onClick={() => setPage(Math.min(totalPages - 1, currentPage + 1))}
                >
                  Sau
                </Button>
              </div>
            </div>
          </div>
        </>
      ) : null}

      {modalMode ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <button type="button" className="hidden flex-1 cursor-default sm:block" aria-label="Đóng" onClick={closeModal} />
          <aside className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
                  {modalMode === 'create' ? 'Tạo mới' : 'Chỉnh sửa'}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  {modalMode === 'create' ? 'Tạo đề mẫu' : 'Sửa đề mẫu'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={isFormSubmitting}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              {modalMode === 'edit' && detailQuery.isLoading ? (
                <Spinner label="Đang tải template..." />
              ) : (
                <ExamTemplateForm
                  key={`${modalMode}-${editingId ?? 'new'}`}
                  mode={modalMode}
                  initialValues={editingInitial}
                  subjectOptions={subjectOptions}
                  questionOptions={questionOptions}
                  topicOptions={topicOptions}
                  isSubmitting={isFormSubmitting}
                  submitError={formError}
                  onSubjectChange={setFormSubjectId}
                  onSubmit={handleSubmit}
                  onCancel={closeModal}
                />
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {deletingTemplate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-slate-900">Xóa template?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Xóa <span className="font-medium text-slate-900">{deletingTemplate.title}</span> khỏi thư
              viện.
            </p>
            {deleteError ? (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {deleteError}
              </p>
            ) : null}
            <div className="mt-5 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={deleteTemplate.isPending}
                onClick={() => setDeletingTemplate(null)}
              >
                Hủy
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                disabled={deleteTemplate.isPending}
                onClick={() => void confirmDelete()}
              >
                {deleteTemplate.isPending ? 'Đang xóa...' : 'Xóa'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="fixed bottom-6 right-6 z-[70] max-w-sm rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-xl">
          <div className="flex items-start gap-2">
            <Library className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" strokeWidth={1.75} />
            <p>{toast}</p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
