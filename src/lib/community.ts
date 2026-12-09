import { AnnouncementCategory, KudosCategory } from '@prisma/client'

export interface AnnouncementCategoryMeta {
  label: string
  color: string
  description: string
}

export const ANNOUNCEMENT_CATEGORY_MAP: Record<AnnouncementCategory, AnnouncementCategoryMeta> = {
  [AnnouncementCategory.GENERAL]: {
    label: 'Thông báo chung',
    color: 'text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950/50 dark:border-sky-800',
    description: 'Tin tức nội bộ, hoạt động thường ngày của công ty',
  },
  [AnnouncementCategory.POLICY]: {
    label: 'Chính sách & Quy định',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800',
    description: 'Cập nhật nội quy lao động, chế độ phúc lợi, quy trình mới',
  },
  [AnnouncementCategory.EVENT]: {
    label: 'Sự kiện & Văn hóa',
    color: 'text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-950/50 dark:border-purple-800',
    description: 'Teambuilding, sinh nhật tháng, Year-End Party, workshop',
  },
  [AnnouncementCategory.URGENT]: {
    label: 'Khẩn cấp / Quan trọng',
    color: 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/50 dark:border-rose-800',
    description: 'Thông báo khẩn cần toàn thể nhân sự nắm bắt ngay lập tức',
  },
}

export interface KudosCategoryMeta {
  label: string
  emoji: string
  color: string
  defaultPoints: number
  description: string
}

export const KUDOS_CATEGORY_MAP: Record<KudosCategory, KudosCategoryMeta> = {
  [KudosCategory.TEAMWORK]: {
    label: 'Đồng đội tuyệt vời',
    emoji: '🤝',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800',
    defaultPoints: 10,
    description: 'Nhiệt tình hỗ trợ, phối hợp ăn ý giúp team hoàn thành mục tiêu',
  },
  [KudosCategory.INNOVATION]: {
    label: 'Sáng tạo & Cải tiến',
    emoji: '💡',
    color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800',
    defaultPoints: 15,
    description: 'Đề xuất ý tưởng mới, tối ưu hóa quy trình và giải pháp kỹ thuật',
  },
  [KudosCategory.LEADERSHIP]: {
    label: 'Dẫn dắt truyền lửa',
    emoji: '🔥',
    color: 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/50 dark:border-rose-800',
    defaultPoints: 20,
    description: 'Định hướng rõ ràng, truyền cảm hứng và hỗ trợ thành viên phát triển',
  },
  [KudosCategory.CUSTOMER]: {
    label: 'Tận tâm khách hàng',
    emoji: '⭐',
    color: 'text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950/50 dark:border-sky-800',
    defaultPoints: 15,
    description: 'Mang lại trải nghiệm xuất sắc cho khách hàng và đối tác',
  },
  [KudosCategory.DEDICATION]: {
    label: 'Cống hiến bền bỉ',
    emoji: '🏆',
    color: 'text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-950/50 dark:border-purple-800',
    defaultPoints: 20,
    description: 'Tinh thần trách nhiệm cao, vượt qua thử thách hoàn thành xuất sắc nhiệm vụ',
  },
}

/**
 * Kiểm tra xem thông báo đã hết hạn hiển thị chưa
 */
export function isAnnouncementExpired(
  expiresAt: Date | string | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  if (!expiresAt) return false
  const exp = new Date(expiresAt)
  return exp.getTime() < referenceDate.getTime()
}

/**
 * Kiểm tra tính hợp lệ khi gửi Kudos giữa hai nhân viên
 */
export function validateKudosTransfer(
  senderId: string,
  receiverId: string,
  points: number
): { valid: boolean; reason?: string } {
  if (!senderId || !receiverId) {
    return { valid: false, reason: 'Thiếu thông tin người gửi hoặc người nhận' }
  }
  if (senderId === receiverId) {
    return { valid: false, reason: 'Bạn không thể tự gửi điểm Kudos cho chính mình' }
  }
  if (points < 5 || points > 50) {
    return { valid: false, reason: 'Số điểm Kudos mỗi lần gửi phải nằm trong khoảng 5 - 50 điểm' }
  }
  return { valid: true }
}

/**
 * Tổng hợp bảng xếp hạng Top nhân viên nhận được nhiều điểm Kudos nhất
 */
export function aggregateTopKudosReceivers(
  kudosList: Array<{
    receiverId: string
    points: number
    receiver?: {
      id: string
      fullName: string
      employeeCode: string
      position?: string | null
    } | null
  }>,
  limit = 5
) {
  const map = new Map<
    string,
    {
      employeeId: string
      fullName: string
      employeeCode: string
      position?: string | null
      totalPoints: number
      kudosCount: number
    }
  >()

  for (const item of kudosList) {
    if (!item.receiver) continue
    const existing = map.get(item.receiverId)
    if (existing) {
      existing.totalPoints += item.points
      existing.kudosCount += 1
    } else {
      map.set(item.receiverId, {
        employeeId: item.receiver.id,
        fullName: item.receiver.fullName,
        employeeCode: item.receiver.employeeCode,
        position: item.receiver.position,
        totalPoints: item.points,
        kudosCount: 1,
      })
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.totalPoints - a.totalPoints || b.kudosCount - a.kudosCount)
    .slice(0, limit)
}
