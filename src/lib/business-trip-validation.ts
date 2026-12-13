import { z } from 'zod'
import { TripStatus } from '@prisma/client'

export const businessTripCreateSchema = z.object({
  title: z
    .string()
    .min(3, 'Tiêu đề công tác phải có ít nhất 3 ký tự')
    .max(120, 'Tiêu đề không được vượt quá 120 ký tự')
    .trim(),
  destination: z
    .string()
    .min(2, 'Địa điểm công tác phải có ít nhất 2 ký tự')
    .max(150)
    .trim(),
  clientName: z.string().max(120).optional().nullable(),
  purpose: z.string().max(500).optional().nullable(),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Ngày bắt đầu không hợp lệ',
  }),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Ngày kết thúc không hợp lệ',
  }),
  estimatedCost: z.number().min(0, 'Chi phí dự kiến không được âm').default(0),
})

export const businessTripUpdateSchema = z.object({
  title: z.string().min(3).max(120).trim().optional(),
  destination: z.string().min(2).max(150).trim().optional(),
  clientName: z.string().max(120).optional().nullable(),
  purpose: z.string().max(500).optional().nullable(),
  actualCost: z.number().min(0).optional(),
  status: z.nativeEnum(TripStatus).optional(),
})

export const tripApproveSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'COMPLETE']),
  rejectReason: z.string().max(300).optional().nullable(),
  actualCost: z.number().min(0).optional(),
})

export const fieldCheckInSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().max(255).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})
