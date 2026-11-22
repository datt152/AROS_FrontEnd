import axios from 'axios'

import {
  DEFAULT_ERROR_MESSAGE,
  lookupErrorCodeMessage,
  lookupHttpStatusMessage,
  lookupMessagePattern,
} from './errorCatalog'
import { isTechnicalErrorMessage, sanitizeErrorMessage } from './sanitizeErrorMessage'

export type ApiErrorBody = {
  message?: string
  error?: string
  title?: string
  detail?: string
  code?: string
  errorCode?: string
  error_code?: string
  hint?: string
  errors?: Record<string, string | string[]> | Array<{ defaultMessage?: string; field?: string; message?: string }>
}

export type ResolvedApiError = {
  /** Thông báo hiện cho người dùng (tiếng Việt, đã sanitize) */
  message: string
  /** Mã lỗi nếu có */
  code: string | null
  /** HTTP status */
  status: number | null
  /** Message thô từ BE / Error — chỉ dùng debug, không hiện UI */
  rawMessage: string | null
}

function readCode(data: ApiErrorBody | null | undefined): string | null {
  if (!data) return null
  for (const key of ['error_code', 'errorCode', 'code'] as const) {
    const value = data[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  // Một số BE để mã ngắn trong `error` (vd. DRAFT, NOT_FOUND)
  if (typeof data.error === 'string') {
    const err = data.error.trim()
    if (/^[A-Z][A-Z0-9_]{1,64}$/.test(err)) return err
  }
  return null
}

function readValidationMessage(data: ApiErrorBody): string | null {
  if (!data.errors) return null
  if (typeof data.errors === 'object' && !Array.isArray(data.errors)) {
    const first = Object.values(data.errors)[0]
    if (typeof first === 'string' && first.trim()) return first.trim()
    if (Array.isArray(first) && typeof first[0] === 'string' && first[0].trim()) {
      return first[0].trim()
    }
  }
  if (Array.isArray(data.errors)) {
    const first = data.errors[0]
    const msg = first?.defaultMessage ?? first?.message
    if (typeof msg === 'string' && msg.trim()) return msg.trim()
  }
  return null
}

function readRawFromBody(data: ApiErrorBody | string | null | undefined): string | null {
  if (data == null) return null
  if (typeof data === 'string') return data.trim() || null
  if (typeof data !== 'object') return null

  const candidates = [
    data.message,
    typeof data.error === 'string' && !/^[A-Z][A-Z0-9_]{1,64}$/.test(data.error.trim())
      ? data.error
      : null,
    data.detail,
    data.hint,
    data.title && data.title !== 'Bad Request' ? data.title : null,
    readValidationMessage(data),
  ]

  for (const item of candidates) {
    if (typeof item === 'string' && item.trim()) return item.trim()
  }
  return null
}

function pickUserMessage(options: {
  code: string | null
  rawMessage: string | null
  status: number | null
  fallback: string
}): string {
  const byCode = lookupErrorCodeMessage(options.code)
  if (byCode) return byCode

  const byPattern = lookupMessagePattern(options.rawMessage)
  if (byPattern) return byPattern

  if (options.rawMessage) {
    const cleaned = sanitizeErrorMessage(options.rawMessage)
    if (cleaned && !isTechnicalErrorMessage(cleaned)) {
      return cleaned
    }
  }

  const byStatus = lookupHttpStatusMessage(options.status)
  if (byStatus) return byStatus

  return options.fallback || DEFAULT_ERROR_MESSAGE
}

/**
 * Chuẩn hóa mọi lỗi API / runtime thành message tiếng Việt an toàn cho UI.
 */
export function resolveApiError(
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE,
): ResolvedApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null
    const axiosCode = error.code ?? ''
    const axiosMessage = error.message ?? ''

    if (axiosCode === 'ECONNABORTED' || /timeout/i.test(axiosMessage)) {
      return {
        message: 'Hết thời gian chờ máy chủ. Vui lòng thử lại sau vài phút.',
        code: axiosCode || 'TIMEOUT',
        status,
        rawMessage: axiosMessage || null,
      }
    }

    if (!error.response) {
      const networkMapped =
        lookupMessagePattern(axiosMessage) ??
        'Không kết nối được máy chủ. Vui lòng kiểm tra mạng internet.'
      return {
        message: networkMapped,
        code: axiosCode || 'NETWORK',
        status: null,
        rawMessage: axiosMessage || null,
      }
    }

    const data = error.response.data as ApiErrorBody | string | undefined
    const body = data && typeof data === 'object' && !Array.isArray(data) ? data : null
    const code = readCode(body)
    const rawMessage =
      readRawFromBody(data) ?? (axiosMessage && axiosMessage !== 'Request failed with status code ' + status ? axiosMessage : null)

    // Blob lỗi (vd. tải PDF) — cố đọc text JSON đã được hook xử lý ở tầng trên;
    // ở đây chỉ fallback theo status/code.
    if (typeof Blob !== 'undefined' && data instanceof Blob) {
      return {
        message: pickUserMessage({ code, rawMessage: null, status, fallback }),
        code,
        status,
        rawMessage: null,
      }
    }

    return {
      message: pickUserMessage({ code, rawMessage, status, fallback }),
      code,
      status,
      rawMessage,
    }
  }

  if (error instanceof Error && error.message) {
    const rawMessage = error.message
    const byCode = lookupErrorCodeMessage(rawMessage)
    return {
      message: pickUserMessage({
        code: byCode ? rawMessage : null,
        rawMessage,
        status: null,
        fallback,
      }),
      code: byCode ? rawMessage.trim() : null,
      status: null,
      rawMessage,
    }
  }

  if (typeof error === 'string' && error.trim()) {
    const rawMessage = error.trim()
    return {
      message: pickUserMessage({ code: null, rawMessage, status: null, fallback }),
      code: null,
      status: null,
      rawMessage,
    }
  }

  return {
    message: fallback || DEFAULT_ERROR_MESSAGE,
    code: null,
    status: null,
    rawMessage: null,
  }
}
