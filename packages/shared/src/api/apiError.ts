import { DEFAULT_ERROR_MESSAGE } from './errorCatalog'
import { resolveApiError, type ResolvedApiError } from './resolveApiError'

export type { ResolvedApiError }
export {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_MESSAGES,
  HTTP_STATUS_MESSAGES,
  MESSAGE_PATTERNS,
  lookupErrorCodeMessage,
  lookupHttpStatusMessage,
  lookupMessagePattern,
} from './errorCatalog'
export { isTechnicalErrorMessage, sanitizeErrorMessage } from './sanitizeErrorMessage'
export { resolveApiError } from './resolveApiError'

/**
 * Thông báo lỗi an toàn cho UI (tiếng Việt, không lộ id / stack).
 * Mọi feature nên gọi hàm này thay vì hiện raw message từ BE.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE,
): string {
  return resolveApiError(error, fallback).message
}

/** Chi tiết đã chuẩn hóa — dùng khi cần code/status kèm message. */
export function getApiErrorDetails(
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE,
): ResolvedApiError {
  return resolveApiError(error, fallback)
}
