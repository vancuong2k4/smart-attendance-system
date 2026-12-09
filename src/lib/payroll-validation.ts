import { z } from 'zod'
import { PayrollStatus } from '@prisma/client'

export const payrollRunCreateSchema = z.object({
  title: z
    .string()
    .min(3, 'Tên kỳ lương phải có ít nhất 3 ký tự')
    .max(120, 'Tên kỳ lương không được vượt quá 120 ký tự')
    .trim(),
  month: z.number().int().min(1, 'Tháng không hợp lệ').max(12, 'Tháng không hợp lệ'),
  year: z.number().int().min(2020).max(2100),
  branchId: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export const payrollRunUpdateSchema = z.object({
  title: z.string().min(3).max(120).trim().optional(),
  status: z.nativeEnum(PayrollStatus).optional(),
  notes: z.string().max(500).optional().nullable(),
})

export const payslipUpdateSchema = z.object({
  allowances: z.number().min(0).optional(),
  bonuses: z.number().min(0).optional(),
  otherDeductions: z.number().min(0).optional(),
  notes: z.string().max(500).optional().nullable(),
})
