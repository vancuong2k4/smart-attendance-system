import { AssetCategory, AssetStatus } from '@prisma/client'

export interface AssetCategoryMeta {
  label: string
  prefix: string
  color: string
  description: string
}

export const ASSET_CATEGORY_MAP: Record<AssetCategory, AssetCategoryMeta> = {
  [AssetCategory.LAPTOP]: {
    label: 'Laptop / PC',
    prefix: 'LAP',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800',
    description: 'Máy tính xách tay, máy tính để bàn phục vụ công việc',
  },
  [AssetCategory.PHONE]: {
    label: 'Điện thoại / Tablet',
    prefix: 'PHN',
    color: 'text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950/50 dark:border-sky-800',
    description: 'Thiết bị di động, máy tính bảng công ty cấp phát',
  },
  [AssetCategory.ACCESS_CARD]: {
    label: 'Thẻ từ / Thẻ NV',
    prefix: 'CRD',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800',
    description: 'Thẻ từ ra vào văn phòng, thẻ gửi xe, thẻ nhân viên',
  },
  [AssetCategory.UNIFORM]: {
    label: 'Đồng phục / Bảo hộ',
    prefix: 'UNI',
    color: 'text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-950/50 dark:border-purple-800',
    description: 'Áo đồng phục, thẻ đeo, đồ bảo hộ lao động',
  },
  [AssetCategory.PERIPHERAL]: {
    label: 'Thiết bị ngoại vi',
    prefix: 'PER',
    color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800',
    description: 'Màn hình rời, bàn phím, chuột, tai nghe, dock sạc',
  },
  [AssetCategory.OTHER]: {
    label: 'Tài sản khác',
    prefix: 'AST',
    color: 'text-slate-700 bg-slate-50 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700',
    description: 'Các trang thiết bị, dụng cụ văn phòng khác',
  },
}

export interface AssetStatusMeta {
  label: string
  color: string
}

export const ASSET_STATUS_MAP: Record<AssetStatus, AssetStatusMeta> = {
  [AssetStatus.AVAILABLE]: {
    label: 'Sẵn sàng cấp phát',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800',
  },
  [AssetStatus.ASSIGNED]: {
    label: 'Đang sử dụng',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800',
  },
  [AssetStatus.MAINTENANCE]: {
    label: 'Đang bảo trì',
    color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800',
  },
  [AssetStatus.LOST]: {
    label: 'Bị mất / Thất lạc',
    color: 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/50 dark:border-rose-800',
  },
  [AssetStatus.RETIRED]: {
    label: 'Đã thanh lý',
    color: 'text-slate-500 bg-slate-100 border-slate-200 dark:text-slate-400 dark:bg-slate-800 dark:border-slate-700',
  },
}

/**
 * Sinh mã tài sản chuẩn theo danh mục (VD: LAP-2026-4821)
 */
export function generateAssetCode(category: AssetCategory, year: number = new Date().getFullYear()): string {
  const prefix = ASSET_CATEGORY_MAP[category]?.prefix || 'AST'
  const random = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}-${year}-${random}`
}

export type WarrantyStatus = 'VALID' | 'EXPIRING_SOON' | 'EXPIRED' | 'NO_WARRANTY'

/**
 * Đánh giá trạng thái bảo hành của tài sản
 */
export function getWarrantyStatus(
  warrantyUntil: Date | string | null | undefined,
  referenceDate: Date = new Date()
): { status: WarrantyStatus; daysRemaining: number | null } {
  if (!warrantyUntil) {
    return { status: 'NO_WARRANTY', daysRemaining: null }
  }

  const target = new Date(warrantyUntil)
  target.setHours(0, 0, 0, 0)

  const current = new Date(referenceDate)
  current.setHours(0, 0, 0, 0)

  const diffDays = Math.round((target.getTime() - current.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return { status: 'EXPIRED', daysRemaining: diffDays }
  }
  if (diffDays <= 30) {
    return { status: 'EXPIRING_SOON', daysRemaining: diffDays }
  }
  return { status: 'VALID', daysRemaining: diffDays }
}
