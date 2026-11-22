import { Download, FileSpreadsheet, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '../../../components/ui/Button'
import { getApiErrorMessage } from '@aros/shared/api/apiError'
import {
  Table,
  TableBody,
  TableCell,
  TableCol,
  TableColGroup,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/Table'
import { useImportQuestions } from '../hooks/useQuestions'
import type { QuestionImportResult } from '../api/questions.api'
import type { TopicItem } from '../types/topic.types'

type QuestionImportDialogProps = {
  topics: TopicItem[]
  initialTopicId: number
  onClose: () => void
  onImported?: () => void
}

export function QuestionImportDialog({
  topics,
  initialTopicId,
  onClose,
  onImported,
}: QuestionImportDialogProps) {
  const importMutation = useImportQuestions()
  const [topicId, setTopicId] = useState(initialTopicId)
  const [file, setFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [result, setResult] = useState<QuestionImportResult | null>(null)

  const selectedTopicName = useMemo(
    () => topics.find((topic) => topic.id === topicId)?.name ?? `Topic #${topicId}`,
    [topics, topicId],
  )

  const busy = importMutation.isPending

  async function handleImport() {
    setFormError(null)
    if (!topicId || topicId <= 0) {
      setFormError('Vui lòng chọn chủ đề')
      return
    }
    if (!file) {
      setFormError('Vui lòng chọn file Excel (.xlsx hoặc .xls)')
      return
    }
    const name = file.name.toLowerCase()
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
      setFormError('File không đúng định dạng. Chỉ chấp nhận .xlsx hoặc .xls')
      return
    }

    try {
      const imported = await importMutation.mutateAsync({ file, topicId })
      setResult(imported)
      onImported?.()
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Không thể import câu hỏi từ Excel'))
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 px-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Đóng" onClick={onClose} />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600">Import Excel</p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">Tải câu hỏi theo chủ đề</h3>
            <p className="mt-1 text-sm text-slate-500">
              Import vào <span className="font-medium text-slate-700">{selectedTopicName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!result ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="import-topic" className="text-sm font-medium text-slate-700">
                  Chủ đề
                </label>
                <select
                  id="import-topic"
                  value={topicId}
                  disabled={busy}
                  onChange={(event) => setTopicId(Number(event.target.value))}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                >
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="import-file" className="text-sm font-medium text-slate-700">
                    File Excel
                  </label>
                  <a
                    href={`${import.meta.env.BASE_URL}templates/question-import.xlsx`}
                    download="question-import.xlsx"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Tải file mẫu
                  </a>
                </div>
                <label
                  htmlFor="import-file"
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <FileSpreadsheet className="h-8 w-8 text-slate-400" strokeWidth={1.5} />
                  <span className="text-sm font-medium text-slate-700">
                    {file ? file.name : 'Chọn file .xlsx hoặc .xls'}
                  </span>
                  <span className="text-xs text-slate-500">Tối đa theo giới hạn máy chủ</span>
                  <input
                    id="import-file"
                    type="file"
                    accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    className="sr-only"
                    disabled={busy}
                    onChange={(event) => {
                      setFormError(null)
                      setFile(event.target.files?.[0] ?? null)
                    }}
                  />
                </label>
              </div>

              {formError ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {formError}
                </p>
              ) : null}
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-center">
                  <p className="text-xs text-slate-500">Tổng dòng</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{result.totalRows}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-center">
                  <p className="text-xs text-emerald-700">Thành công</p>
                  <p className="mt-1 text-lg font-semibold text-emerald-800">{result.successCount}</p>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-center">
                  <p className="text-xs text-red-600">Lỗi</p>
                  <p className="mt-1 text-lg font-semibold text-red-700">{result.errorCount}</p>
                </div>
              </div>

              {result.errors.length > 0 ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Chi tiết lỗi
                  </div>
                  <div className="max-h-64 overflow-auto">
                    <Table>
                      <TableColGroup>
                        <TableCol width="4rem" />
                        <TableCol />
                        <TableCol />
                      </TableColGroup>
                      <TableHeader>
                        <TableRow className="border-b-0 hover:bg-transparent">
                          <TableHead>Dòng</TableHead>
                          <TableHead>Nội dung</TableHead>
                          <TableHead>Lỗi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.errors.map((item, index) => (
                          <TableRow key={`${item.rowNumber}-${index}`}>
                            <TableCell className="align-top text-sm tabular-nums text-slate-700">
                              {item.rowNumber || '—'}
                            </TableCell>
                            <TableCell className="align-top text-sm text-slate-700">
                              {item.questionContent || '—'}
                            </TableCell>
                            <TableCell className="align-top text-sm text-red-600">
                              {item.errorMessages.length > 0
                                ? item.errorMessages.join('; ')
                                : 'Lỗi không xác định'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  Import hoàn tất, không có dòng lỗi.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t border-slate-200 px-5 py-4">
          <Button type="button" variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>
            {result ? 'Đóng' : 'Hủy'}
          </Button>
          {!result ? (
            <Button
              type="button"
              className="flex-1"
              disabled={busy}
              onClick={() => void handleImport()}
            >
              {busy ? 'Đang import...' : 'Import'}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
