import { apiClient } from '../../../lib/axios'
import type {
  AnswerOptionItem,
  Difficulty,
  QuestionItem,
  QuestionPayload,
  QuestionType,
} from '../types/question.types'

type QuestionDto = {
  questionId?: number
  id?: number
  subjectId?: number
  topicId?: number | null
  topicName?: string | null
  content?: string
  difficulty?: Difficulty | null
  explanation?: string | null
  options?: AnswerOptionItem[]
  type?: QuestionType
}

export type QuestionsPageResult = {
  items: QuestionItem[]
  totalElements: number
  totalPages: number
  page: number
  size: number
}

function normalizeQuestion(dto: QuestionDto): QuestionItem | null {
  const questionId = dto.questionId ?? dto.id
  if (questionId === undefined || dto.subjectId === undefined || !dto.content || !dto.type) return null

  return {
    questionId,
    subjectId: dto.subjectId,
    topicId: dto.topicId ?? null,
    topicName: dto.topicName ?? null,
    content: dto.content,
    difficulty: dto.difficulty ?? null,
    explanation: dto.explanation ?? null,
    options: dto.options ?? [],
    type: dto.type,
  }
}

function unwrapPage(data: unknown): {
  items: QuestionDto[]
  totalElements: number
  totalPages: number
  page: number
  size: number
} {
  if (Array.isArray(data)) {
    return {
      items: data as QuestionDto[],
      totalElements: data.length,
      totalPages: 1,
      page: 0,
      size: data.length,
    }
  }

  if (data && typeof data === 'object') {
    const record = data as {
      content?: unknown
      data?: unknown
      totalElements?: number
      totalPages?: number
      number?: number
      size?: number
    }

    const items = Array.isArray(record.content)
      ? (record.content as QuestionDto[])
      : Array.isArray(record.data)
        ? (record.data as QuestionDto[])
        : []

    const size = record.size ?? items.length
    const totalElements = record.totalElements ?? items.length
    const totalPages = record.totalPages ?? Math.max(1, Math.ceil(totalElements / Math.max(size, 1)))

    return {
      items,
      totalElements,
      totalPages,
      page: record.number ?? 0,
      size,
    }
  }

  return { items: [], totalElements: 0, totalPages: 0, page: 0, size: 0 }
}

export type GetQuestionsParams = {
  subjectId?: number
  topicId?: number
  page?: number
  size?: number
}

export async function getQuestions(params: GetQuestionsParams): Promise<QuestionsPageResult> {
  const response = await apiClient.get<unknown>('/v1/questions', {
    params: {
      ...(params.topicId !== undefined ? { topicId: params.topicId } : {}),
      ...(params.subjectId !== undefined ? { subjectId: params.subjectId } : {}),
      page: params.page ?? 0,
      size: params.size ?? 10,
    },
  })

  const pageData = unwrapPage(response.data)
  const items = pageData.items
    .map(normalizeQuestion)
    .filter((item): item is QuestionItem => item !== null)

  return {
    items,
    totalElements: pageData.totalElements,
    totalPages: pageData.totalPages,
    page: pageData.page,
    size: pageData.size,
  }
}

export async function createQuestion(payload: QuestionPayload) {
  const response = await apiClient.post<QuestionDto>('/v1/questions', payload)
  const question = normalizeQuestion(response.data)
  if (question) return question

  return {
    questionId: Date.now(),
    subjectId: payload.subjectId,
    topicId: payload.topicId ?? null,
    topicName: null,
    content: payload.content,
    difficulty: payload.difficulty,
    explanation: payload.explanation || null,
    options: payload.options,
    type: payload.type,
  }
}

export async function updateQuestion(id: number, payload: QuestionPayload) {
  const response = await apiClient.put<QuestionDto>(`/v1/questions/${id}`, payload)
  const question = normalizeQuestion(response.data)
  if (question) return question

  return {
    questionId: id,
    subjectId: payload.subjectId,
    topicId: payload.topicId ?? null,
    topicName: null,
    content: payload.content,
    difficulty: payload.difficulty,
    explanation: payload.explanation || null,
    options: payload.options,
    type: payload.type,
  }
}

export async function deleteQuestion(id: number) {
  await apiClient.delete(`/v1/questions/${id}`)
}

export type QuestionImportErrorItem = {
  rowNumber: number
  questionContent: string
  errorMessages: string[]
}

export type QuestionImportResult = {
  totalRows: number
  successCount: number
  errorCount: number
  errors: QuestionImportErrorItem[]
}

type QuestionImportErrorDto = {
  rowNumber?: number
  row?: number
  questionContent?: string
  content?: string
  errorMessages?: string[]
  messages?: string[]
  message?: string
}

type QuestionImportResultDto = {
  totalRows?: number
  successCount?: number
  errorCount?: number
  errors?: QuestionImportErrorDto[]
  data?: QuestionImportResultDto
}

function normalizeImportResult(data: unknown): QuestionImportResult {
  const root =
    data && typeof data === 'object' && 'data' in data && (data as QuestionImportResultDto).data
      ? (data as QuestionImportResultDto).data!
      : (data as QuestionImportResultDto | null)

  if (!root || typeof root !== 'object') {
    throw new Error('Kết quả import không hợp lệ')
  }

  const errors = (root.errors ?? []).map((item) => {
    const messages =
      item.errorMessages ??
      item.messages ??
      (typeof item.message === 'string' && item.message.trim() ? [item.message.trim()] : [])
    return {
      rowNumber: item.rowNumber ?? item.row ?? 0,
      questionContent: item.questionContent ?? item.content ?? '',
      errorMessages: messages.filter((msg): msg is string => typeof msg === 'string' && msg.trim() !== ''),
    }
  })

  const successCount = root.successCount ?? 0
  const errorCount = root.errorCount ?? errors.length
  const totalRows = root.totalRows ?? successCount + errorCount

  return { totalRows, successCount, errorCount, errors }
}

/** Upload Excel tạo hàng loạt câu hỏi vào 1 topic — `POST /v1/questions/import` */
export async function importQuestions(file: File, topicId: number): Promise<QuestionImportResult> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('topicId', String(topicId))

  const response = await apiClient.post<unknown>('/v1/questions/import', formData, {
    timeout: 120_000,
    transformRequest: [
      (data, headers) => {
        // Để browser tự gắn multipart boundary — bỏ Content-Type JSON mặc định
        if (typeof FormData !== 'undefined' && data instanceof FormData) {
          if (headers && typeof (headers as { delete?: (key: string) => void }).delete === 'function') {
            ;(headers as { delete: (key: string) => void }).delete('Content-Type')
          } else if (headers) {
            delete (headers as Record<string, unknown>)['Content-Type']
          }
        }
        return data
      },
    ],
  })

  return normalizeImportResult(response.data)
}
