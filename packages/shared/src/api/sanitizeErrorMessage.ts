/**
 * Làm sạch message trước khi hiện cho người dùng:
 * - bỏ UUID / id số / path kỹ thuật
 * - rút gọn khoảng trắng
 */

const UUID_RE =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi

/** examId=12, user_id: 3, id=45, (#123) */
const ID_ASSIGN_RE =
  /\b(?:[a-z_]*id|code|version(?:Code)?)\s*[:=#]\s*["']?[\w.-]+["']?/gi

const HASH_ID_RE = /\(#?\d{2,}\)/g
const BRACKET_ID_RE = /\[\s*id\s*[:=]?\s*\d+\s*\]/gi

/** Stack / class path kiểu Java */
const JAVA_TRACE_RE = /\b(?:at\s+)?(?:[a-z_][\w$]*\.){2,}[\w$]+(?:\([^)]*\))?/gi

const HEX_LONG_RE = /\b0x[0-9a-f]{6,}\b/gi
const LONG_NUMERIC_ID_RE = /\b\d{6,}\b/g

const MULTI_SPACE_RE = /\s{2,}/g
const TRAILING_PUNCT_RE = /[\s:;,\-–—|/]+$/g

export function sanitizeErrorMessage(message: string): string {
  let text = message.trim()
  if (!text) return text

  text = text
    .replace(UUID_RE, '')
    .replace(ID_ASSIGN_RE, '')
    .replace(HASH_ID_RE, '')
    .replace(BRACKET_ID_RE, '')
    .replace(JAVA_TRACE_RE, '')
    .replace(HEX_LONG_RE, '')
    .replace(LONG_NUMERIC_ID_RE, '')
    .replace(MULTI_SPACE_RE, ' ')
    .replace(TRAILING_PUNCT_RE, '')
    .trim()

  return text
}

/** Message mang tính kỹ thuật / tiếng Anh hệ thống — không nên hiện raw cho user. */
export function isTechnicalErrorMessage(message: string): boolean {
  const text = message.trim()
  if (!text) return true

  if (/Exception|StackTrace|NullPointer|SQLException|Hibernate|org\.springframework|at com\./i.test(text)) {
    return true
  }
  if (/\b(status|statusCode|errorCode)\s*[:=]\s*\d+/i.test(text)) return true
  if (/^https?:\/\//i.test(text)) return true

  const hasVietnamese =
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      text,
    )

  if (
    !hasVietnamese &&
    /\b(error|failed|failure|invalid|denied|forbidden|unauthorized|not found|bad request|internal|exception|cannot|unable|rejected)\b/i.test(
      text,
    )
  ) {
    return true
  }

  return false
}
