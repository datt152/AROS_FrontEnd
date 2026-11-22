import {
  isTechnicalErrorMessage,
  lookupErrorCodeMessage,
  lookupMessagePattern,
  sanitizeErrorMessage,
} from '../../../api/apiError'

/**
 * Map lỗi take/submit — dùng catalog lỗi chung.
 * Giữ API này để ExamTake / PracticeTake không phải đổi call-site.
 */
export function mapExamTakeError(messageOrCode: string) {
  const text = messageOrCode.trim()
  if (!text) return 'Không thể vào làm bài.'

  const byCode = lookupErrorCodeMessage(text)
  if (byCode) return byCode

  const byPattern = lookupMessagePattern(text)
  if (byPattern) return byPattern

  const cleaned = sanitizeErrorMessage(text)
  if (cleaned && !isTechnicalErrorMessage(cleaned)) return cleaned

  return 'Không thể vào làm bài.'
}
