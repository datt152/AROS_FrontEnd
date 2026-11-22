/**
 * Catalog lỗi user-facing (tiếng Việt) — một nguồn cho web + mobile.
 * Ưu tiên map theo errorCode; sau đó pattern message; cuối cùng HTTP status / fallback.
 */

export const DEFAULT_ERROR_MESSAGE = 'Đã xảy ra lỗi. Vui lòng thử lại.'

/** HTTP status → thông báo an toàn cho người dùng */
export const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: 'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thông tin.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  408: 'Hết thời gian chờ máy chủ. Vui lòng thử lại.',
  409: 'Dữ liệu bị xung đột. Vui lòng làm mới trang và thử lại.',
  413: 'Dữ liệu gửi lên quá lớn. Vui lòng giảm kích thước và thử lại.',
  415: 'Định dạng dữ liệu không được hỗ trợ.',
  422: 'Dữ liệu gửi lên chưa đúng. Vui lòng kiểm tra lại.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',
  500: 'Máy chủ gặp sự cố. Vui lòng thử lại sau.',
  502: 'Máy chủ tạm thời không phản hồi. Vui lòng thử lại sau.',
  503: 'Dịch vụ đang bảo trì hoặc quá tải. Vui lòng thử lại sau.',
  504: 'Hết thời gian chờ cổng máy chủ. Vui lòng thử lại sau.',
}

/**
 * Mã lỗi ổn định từ BE / domain → tiếng Việt.
 * Key so khớp không phân biệt hoa thường.
 */
export const ERROR_CODE_MESSAGES: Record<string, string> = {
  // Auth / account
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  BAD_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  USER_NOT_FOUND: 'Không tìm thấy tài khoản.',
  EMAIL_ALREADY_EXISTS: 'Email này đã được sử dụng.',
  USERNAME_ALREADY_EXISTS: 'Tên đăng nhập đã được sử dụng.',
  ACCOUNT_DISABLED: 'Tài khoản đã bị khóa.',
  TOKEN_EXPIRED: 'Liên kết hoặc phiên đã hết hạn. Vui lòng thử lại.',
  INVALID_TOKEN: 'Liên kết không hợp lệ hoặc đã hết hạn.',
  PASSWORD_MISMATCH: 'Mật khẩu xác nhận không khớp.',
  WEAK_PASSWORD: 'Mật khẩu chưa đủ mạnh. Vui lòng chọn mật khẩu khác.',

  // Exam take / submit
  DRAFT: 'Đề thi còn ở trạng thái nháp.',
  CLOSED: 'Đề thi đã đóng.',
  COMPLETED: 'Đề thi đã hoàn thành.',
  OUT_OF_WINDOW: 'Ngoài khung giờ làm bài.',
  NOT_ENROLLED: 'Bạn không thuộc lớp được giao đề.',
  NO_CLASSROOM: 'Đề chưa được giao cho lớp nào.',
  NO_VERSION: 'Đề chưa có mã đề.',
  ALREADY_SUBMITTED: 'Bạn đã nộp bài cho đề này.',
  TIME_UP: 'Đã hết giờ làm bài.',

  // Common domain
  NOT_FOUND: 'Không tìm thấy dữ liệu yêu cầu.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  VALIDATION_ERROR: 'Dữ liệu gửi lên chưa đúng. Vui lòng kiểm tra lại.',
  CONFLICT: 'Dữ liệu bị xung đột. Vui lòng làm mới trang và thử lại.',
  DUPLICATE: 'Dữ liệu đã tồn tại.',
  INTERNAL_ERROR: 'Máy chủ gặp sự cố. Vui lòng thử lại sau.',

  // OMR (mô tả ngắn — UI chi tiết vẫn dùng omrErrors khi cần)
  OMR_RET_MARKERS_NOT_FOUND: 'Không nhận diện được phiếu. Kiểm tra 4 góc đen trên phiếu.',
  OMR_RET_NO_PAPER: 'Không thấy tờ giấy. Đặt phiếu phẳng và chụp lại.',
  OMR_RET_NO_EDGES: 'Ảnh quá mờ hoặc thiếu sáng. Hãy chụp lại.',
  OMR_RET_MARKERS_TOO_CLOSE: 'Góc phiếu không hợp lệ. Chụp toàn bộ phiếu.',
  OMR_RET_INVALID_IMAGE: 'Ảnh không hợp lệ. Vui lòng chọn hoặc chụp lại.',
  OMR_RET_REQUIRED: 'Ảnh chưa đủ điều kiện. Vui lòng chụp lại phiếu.',
  OMR_VAL_INVALID_CONTENT_TYPE: 'Sai định dạng file. Chỉ chấp nhận JPG hoặc PNG.',
  OMR_VAL_EMPTY_FILE: 'File trống. Hãy chọn lại ảnh phiếu.',
  OMR_VAL_DECODE_FAILED: 'Không đọc được ảnh. Kiểm tra định dạng file.',
  OMR_VAL_INVALID_PARAM: 'Tham số không hợp lệ. Vui lòng thử lại.',
  OMR_SYS_ENCODE_FAILED: 'Lỗi xử lý ảnh. Vui lòng thử lại.',
  OMR_SYS_UPLOAD_FAILED: 'Lỗi lưu ảnh. Vui lòng thử lại sau ít phút.',
  OMR_SYS_INTERNAL: 'Lỗi hệ thống OMR. Vui lòng thử lại.',
}

/** Pattern khớp message thô (BE cũ / Spring / axios) → tiếng Việt */
export const MESSAGE_PATTERNS: Array<{ test: RegExp; message: string }> = [
  // Network / axios
  { test: /^network error$/i, message: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng internet.' },
  { test: /timeout|timed?\s*out|econnaborted/i, message: 'Hết thời gian chờ máy chủ. Vui lòng thử lại sau vài phút.' },
  { test: /failed to fetch|err_network|enotfound|econnrefused/i, message: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng internet.' },

  // HTTP phrases
  { test: /^bad request$/i, message: HTTP_STATUS_MESSAGES[400]! },
  { test: /^unauthorized$/i, message: HTTP_STATUS_MESSAGES[401]! },
  { test: /^forbidden$/i, message: HTTP_STATUS_MESSAGES[403]! },
  { test: /^not found$/i, message: HTTP_STATUS_MESSAGES[404]! },
  { test: /internal server error/i, message: HTTP_STATUS_MESSAGES[500]! },
  { test: /access is denied|access denied/i, message: HTTP_STATUS_MESSAGES[403]! },
  { test: /method not allowed/i, message: 'Phương thức không được hỗ trợ.' },
  { test: /unsupported media type/i, message: HTTP_STATUS_MESSAGES[415]! },
  { test: /too many requests/i, message: HTTP_STATUS_MESSAGES[429]! },
  { test: /service unavailable/i, message: HTTP_STATUS_MESSAGES[503]! },
  { test: /gateway timeout/i, message: HTTP_STATUS_MESSAGES[504]! },

  // Auth
  { test: /bad credentials|invalid credentials|sai (email|mật khẩu)|incorrect password/i, message: ERROR_CODE_MESSAGES.INVALID_CREDENTIALS! },
  { test: /jwt expired|token expired|token.*hết hạn/i, message: ERROR_CODE_MESSAGES.TOKEN_EXPIRED! },
  { test: /full authentication is required/i, message: HTTP_STATUS_MESSAGES[401]! },

  // Exam take (legacy message strings)
  { test: /Bài thi chưa được mở \(DRAFT\)/i, message: ERROR_CODE_MESSAGES.DRAFT! },
  { test: /Bạn không thuộc lớp được giao đề thi này/i, message: ERROR_CODE_MESSAGES.NOT_ENROLLED! },
  { test: /Đề thi chưa được giao cho lớp nào/i, message: ERROR_CODE_MESSAGES.NO_CLASSROOM! },
  { test: /Bạn đã nộp bài thi này rồi/i, message: ERROR_CODE_MESSAGES.ALREADY_SUBMITTED! },
  { test: /Đã hết thời gian làm bài/i, message: ERROR_CODE_MESSAGES.TIME_UP! },
  { test: /Bài thi chưa được tạo mã đề/i, message: ERROR_CODE_MESSAGES.NO_VERSION! },

  // Validation / domain English leftovers
  { test: /already exists/i, message: ERROR_CODE_MESSAGES.DUPLICATE! },
  { test: /does not exist|could not (be )?find|no .* found/i, message: ERROR_CODE_MESSAGES.NOT_FOUND! },
  { test: /must (not )?be|is required|validation failed/i, message: ERROR_CODE_MESSAGES.VALIDATION_ERROR! },
  { test: /constraint|duplicate key|unique constraint/i, message: ERROR_CODE_MESSAGES.DUPLICATE! },
  { test: /invalid user profile response/i, message: 'Không đọc được thông tin tài khoản. Vui lòng thử lại.' },

  // Exam template / import
  { test: /topic .* not (found|exist)|chủ đề không tồn tại/i, message: 'Chủ đề không tồn tại.' },
  { test: /subject .* not (found|exist)|môn học không tồn tại/i, message: 'Môn học không tồn tại.' },
  {
    test: /unsupported (file )?format|invalid (excel )?file|wrong format/i,
    message: 'File không đúng định dạng. Vui lòng dùng Excel (.xlsx hoặc .xls).',
  },
]

export function lookupErrorCodeMessage(code: string | null | undefined): string | null {
  if (!code) return null
  const normalized = code.trim()
  if (!normalized) return null
  const direct = ERROR_CODE_MESSAGES[normalized] ?? ERROR_CODE_MESSAGES[normalized.toUpperCase()]
  if (direct) return direct
  // case-insensitive scan
  const upper = normalized.toUpperCase()
  for (const [key, value] of Object.entries(ERROR_CODE_MESSAGES)) {
    if (key.toUpperCase() === upper) return value
  }
  return null
}

export function lookupMessagePattern(raw: string | null | undefined): string | null {
  if (!raw) return null
  const text = raw.trim()
  if (!text) return null
  for (const entry of MESSAGE_PATTERNS) {
    if (entry.test.test(text)) return entry.message
  }
  return null
}

export function lookupHttpStatusMessage(status: number | null | undefined): string | null {
  if (status == null || !Number.isFinite(status)) return null
  return HTTP_STATUS_MESSAGES[status] ?? null
}
