import { z } from 'zod'
import { AssetCategory, AssetStatus } from '@prisma/client'

export const assetCreateSchema = z.object({
  assetCode: z
    .string()
    .min(3, 'Mã tài sản phải có ít nhất 3 ký tự')
    .max(50, 'Mã tài sản không được vượt quá 50 ký tự')
    .trim(),
  name: z
    .string()
    .min(2, 'Tên tài sản phải có ít nhất 2 ký tự')
    .max(120, 'Tên tài sản không được vượt quá 120 ký tự')
    .trim(),
  category: z.nativeEnum(AssetCategory),
  status: z.nativeEnum(AssetStatus).default(AssetStatus.AVAILABLE),
  brand: z.string().max(80).optional().nullable(),
  model: z.string().max(80).optional().nullable(),
  serialNumber: z.string().max(100).optional().nullable(),
  purchaseDate: z
    .string()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: 'Ngày mua không hợp lệ',
    })
    .optional()
    .nullable(),
  purchasePrice: z.number().min(0, 'Giá trị tài sản không được âm').default(0),
  warrantyUntil: z
    .string()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: 'Ngày hết hạn bảo hành không hợp lệ',
    })
    .optional()
    .nullable(),
  branchId: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export const assetUpdateSchema = assetCreateSchema.partial()

export const assetAssignSchema = z.object({
  employeeId: z.string().min(1, 'Vui lòng chọn nhân viên nhận tài sản'),
  conditionOut: z.string().max(255).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  assignedAt: z
    .string()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: 'Ngày bàn giao không hợp lệ',
    })
    .optional(),
})

export const assetReturnSchema = z.object({
  conditionIn: z.string().max(255).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  nextStatus: z.nativeEnum(AssetStatus).default(AssetStatus.AVAILABLE),
  returnedAt: z
    .string()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: 'Ngày thu hồi không hợp lệ',
    })
    .optional(),
})
