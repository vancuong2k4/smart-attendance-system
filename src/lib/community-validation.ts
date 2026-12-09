import { z } from 'zod'
import { AnnouncementCategory, KudosCategory } from '@prisma/client'

export const announcementCreateSchema = z.object({
  title: z
    .string()
    .min(3, 'Tiêu đề thông báo phải có ít nhất 3 ký tự')
    .max(150, 'Tiêu đề không được vượt quá 150 ký tự')
    .trim(),
  content: z
    .string()
    .min(5, 'Nội dung thông báo phải có ít nhất 5 ký tự')
    .max(5000, 'Nội dung không được vượt quá 5000 ký tự')
    .trim(),
  category: z.nativeEnum(AnnouncementCategory).default(AnnouncementCategory.GENERAL),
  isPinned: z.boolean().default(false),
  branchId: z.string().optional().nullable(),
  expiresAt: z
    .string()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: 'Ngày hết hạn hiển thị không hợp lệ',
    })
    .optional()
    .nullable(),
})

export const announcementUpdateSchema = announcementCreateSchema.partial()

export const kudosCreateSchema = z.object({
  receiverId: z.string().min(1, 'Vui lòng chọn đồng nghiệp để gửi Kudos'),
  category: z.nativeEnum(KudosCategory).default(KudosCategory.TEAMWORK),
  points: z
    .number()
    .int()
    .min(5, 'Điểm thưởng tối thiểu là 5')
    .max(50, 'Điểm thưởng tối đa là 50')
    .default(10),
  message: z
    .string()
    .min(5, 'Lời nhắn ghi nhận phải có ít nhất 5 ký tự')
    .max(500, 'Lời nhắn không được vượt quá 500 ký tự')
    .trim(),
  isPublic: z.boolean().default(true),
})
