import { PayrollStatus } from '@prisma/client'

export interface PayrollStatusMeta {
  label: string
  color: string
  description: string
}

export const PAYROLL_STATUS_MAP: Record<PayrollStatus, PayrollStatusMeta> = {
  [PayrollStatus.DRAFT]: {
    label: 'Bản nháp',
    color: 'text-slate-700 bg-slate-100 border-slate-300 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700',
    description: 'Bảng lương mới khởi tạo, có thể tính toán lại hoặc điều chỉnh thưởng/phạt',
  },
  [PayrollStatus.REVIEWING]: {
    label: 'Chờ phê duyệt',
    color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800',
    description: 'Kế toán / Nhân sự đã chốt số liệu, đang chờ Ban Giám đốc phê duyệt',
  },
  [PayrollStatus.APPROVED]: {
    label: 'Đã duyệt (Khóa sổ)',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800',
    description: 'Bảng lương đã được duyệt và khóa sổ, sẵn sàng chi trả',
  },
  [PayrollStatus.PAID]: {
    label: 'Đã chi trả & Phát hành',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800',
    description: 'Đã thanh toán và gửi phiếu lương điện tử đến toàn thể nhân viên',
  },
}

export const PERSONAL_DEDUCTION_VND = 11_000_000 // Giảm trừ gia cảnh bản thân 11 triệu VNĐ
export const DEPENDENT_DEDUCTION_VND = 4_400_000 // Giảm trừ người phụ thuộc 4.4 triệu VNĐ
export const MAX_SOCIAL_INSURANCE_CAP = 46_800_000 // Trần đóng BHXH (20 x lương cơ sở 2.34tr)

export interface InsuranceBreakdown {
  socialInsurance: number // 8%
  healthInsurance: number // 1.5%
  unemploymentIns: number // 1%
  totalInsurance: number  // 10.5%
}

/**
 * Tính các khoản trích đóng Bảo hiểm bắt buộc của người lao động (10.5%)
 */
export function calculateInsuranceDeductions(insuranceSalary: number): InsuranceBreakdown {
  if (!insuranceSalary || insuranceSalary <= 0) {
    return {
      socialInsurance: 0,
      healthInsurance: 0,
      unemploymentIns: 0,
      totalInsurance: 0,
    }
  }

  const cappedSalary = Math.min(insuranceSalary, MAX_SOCIAL_INSURANCE_CAP)
  const socialInsurance = Math.round(cappedSalary * 0.08)
  const healthInsurance = Math.round(cappedSalary * 0.015)
  const unemploymentIns = Math.round(insuranceSalary * 0.01)

  return {
    socialInsurance,
    healthInsurance,
    unemploymentIns,
    totalInsurance: socialInsurance + healthInsurance + unemploymentIns,
  }
}

/**
 * Tính thuế Thu nhập Cá nhân (TNCN) theo biểu thuế lũy tiến từng phần 7 bậc của Việt Nam
 * @param taxableIncome Thu nhập tính thuế = Thu nhập chịu thuế - Bảo hiểm - Giảm trừ gia cảnh
 */
export function calculateVietnamesePIT(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0

  const brackets = [
    { limit: 5_000_000, rate: 0.05 },
    { limit: 10_000_000, rate: 0.1 },
    { limit: 18_000_000, rate: 0.15 },
    { limit: 32_000_000, rate: 0.2 },
    { limit: 52_000_000, rate: 0.25 },
    { limit: 80_000_000, rate: 0.3 },
    { limit: Infinity, rate: 0.35 },
  ]

  let remaining = taxableIncome
  let prevLimit = 0
  let totalTax = 0

  for (const bracket of brackets) {
    if (remaining <= 0) break
    const span = bracket.limit - prevLimit
    const taxableInBracket = Math.min(remaining, span)
    totalTax += taxableInBracket * bracket.rate
    remaining -= taxableInBracket
    prevLimit = bracket.limit
  }

  return Math.round(totalTax)
}

export interface ComputePayslipInput {
  baseSalary: number
  insuranceSalary: number
  standardWorkDays: number
  actualWorkDays: number
  paidLeaveDays: number
  otHours: number
  otMultiplier?: number
  allowances?: number
  bonuses?: number
  otherDeductions?: number
  dependentsCount?: number
}

export interface ComputedPayslipResult {
  standardWorkDays: number
  actualWorkDays: number
  paidLeaveDays: number
  otHours: number
  baseSalary: number
  insuranceSalary: number
  proratedSalary: number
  otPay: number
  allowances: number
  bonuses: number
  socialInsurance: number
  healthInsurance: number
  unemploymentIns: number
  personalIncomeTax: number
  otherDeductions: number
  grossIncome: number
  netSalary: number
}

/**
 * Tính toán toàn bộ Phiếu lương điện tử (Gross -> Net) cho một nhân viên
 */
export function computeEmployeePayslip(input: ComputePayslipInput): ComputedPayslipResult {
  const stdDays = input.standardWorkDays > 0 ? input.standardWorkDays : 22
  const paidDays = Math.min(stdDays, input.actualWorkDays + input.paidLeaveDays)

  // 1. Lương theo ngày công thực tế (bao gồm phép có lương)
  const dailyRate = input.baseSalary / stdDays
  const proratedSalary = Math.round(dailyRate * paidDays)

  // 2. Lương làm thêm giờ (OT): mặc định 150% lương giờ tiêu chuẩn (8 giờ/ngày)
  const hourlyRate = dailyRate / 8
  const otMultiplier = input.otMultiplier ?? 1.5
  const otPay = Math.round(hourlyRate * input.otHours * otMultiplier)

  const allowances = Math.round(input.allowances ?? 0)
  const bonuses = Math.round(input.bonuses ?? 0)
  const otherDeductions = Math.round(input.otherDeductions ?? 0)

  // 3. Tổng thu nhập trước khấu trừ (Gross Income)
  const grossIncome = proratedSalary + otPay + allowances + bonuses

  // 4. Các khoản trích bảo hiểm (10.5%)
  const insurance = calculateInsuranceDeductions(input.insuranceSalary)

  // 5. Thuế TNCN (Giảm trừ bản thân 11tr + người phụ thuộc + bảo hiểm)
  const totalFamilyDeduction =
    PERSONAL_DEDUCTION_VND + (input.dependentsCount ?? 0) * DEPENDENT_DEDUCTION_VND
  const taxableIncome = Math.max(0, grossIncome - insurance.totalInsurance - totalFamilyDeduction)
  const personalIncomeTax = calculateVietnamesePIT(taxableIncome)

  // 6. Thực lĩnh (Net Salary)
  const totalAllDeductions = insurance.totalInsurance + personalIncomeTax + otherDeductions
  const netSalary = Math.max(0, grossIncome - totalAllDeductions)

  return {
    standardWorkDays: stdDays,
    actualWorkDays: input.actualWorkDays,
    paidLeaveDays: input.paidLeaveDays,
    otHours: input.otHours,
    baseSalary: input.baseSalary,
    insuranceSalary: input.insuranceSalary,
    proratedSalary,
    otPay,
    allowances,
    bonuses,
    socialInsurance: insurance.socialInsurance,
    healthInsurance: insurance.healthInsurance,
    unemploymentIns: insurance.unemploymentIns,
    personalIncomeTax,
    otherDeductions,
    grossIncome,
    netSalary,
  }
}

export function generatePayrollRunCode(year: number, month: number, suffix?: string): string {
  const m = String(month).padStart(2, '0')
  return suffix ? `PAY-${year}-${m}-${suffix}` : `PAY-${year}-${m}`
}
