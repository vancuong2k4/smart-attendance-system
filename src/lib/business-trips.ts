import { TripStatus } from '@prisma/client'

export interface TripStatusMeta {
  label: string
  color: string
  description: string
}

export const TRIP_STATUS_MAP: Record<TripStatus, TripStatusMeta> = {
  [TripStatus.PENDING]: {
    label: 'Chờ phê duyệt',
    color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800',
    description: 'Đơn công tác mới nộp, đang chờ quản lý xem xét duyệt',
  },
  [TripStatus.APPROVED]: {
    label: 'Đã duyệt',
    color: 'text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950/50 dark:border-sky-800',
    description: 'Đã phê duyệt, sẵn sàng cho nhân viên chấm công lưu động GPS',
  },
  [TripStatus.IN_PROGRESS]: {
    label: 'Đang công tác',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800',
    description: 'Nhân viên đang thực hiện công tác và đã ghi nhận check-in thực địa',
  },
  [TripStatus.COMPLETED]: {
    label: 'Đã hoàn thành',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800',
    description: 'Chuyến công tác đã kết thúc và hoàn tất quyết toán',
  },
  [TripStatus.REJECTED]: {
    label: 'Từ chối',
    color: 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/50 dark:border-rose-800',
    description: 'Đơn công tác không được phê duyệt',
  },
  [TripStatus.CANCELLED]: {
    label: 'Đã hủy',
    color: 'text-slate-600 bg-slate-100 border-slate-300 dark:text-slate-400 dark:bg-slate-800 dark:border-slate-700',
    description: 'Nhân viên đã hủy kế hoạch công tác',
  },
}

/**
 * Sinh mã đơn công tác chuẩn (VD: TRIP-202612-4821)
 */
export function generateTripCode(refDate: Date = new Date()): string {
  const year = refDate.getFullYear()
  const month = String(refDate.getMonth() + 1).padStart(2, '0')
  const random = Math.floor(1000 + Math.random() * 9000)
  return `TRIP-${year}${month}-${random}`
}

/**
 * Tính số ngày công tác (bao gồm cả ngày đi và ngày về)
 */
export function calculateTripDurationDays(
  startDate: Date | string,
  endDate: Date | string
): number {
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const end = new Date(endDate)
  end.setHours(0, 0, 0, 0)

  if (end.getTime() < start.getTime()) return 0
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
}

/**
 * Kiểm tra tọa độ GPS hợp lệ
 */
export function isValidGpsCoordinates(latitude: number, longitude: number): boolean {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return false
  if (isNaN(latitude) || isNaN(longitude)) return false
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180
}

/**
 * Kiểm tra xem đơn công tác có cho phép chấm công lưu động tại thời điểm hiện tại hay không
 */
export function canCheckInOnTrip(status: TripStatus): boolean {
  return status === TripStatus.APPROVED || status === TripStatus.IN_PROGRESS
}
