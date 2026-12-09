import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { UserRole, PayrollStatus } from '@prisma/client'
import {
  calculateInsuranceDeductions,
  calculateVietnamesePIT,
  computeEmployeePayslip,
  generatePayrollRunCode,
} from '@/lib/payroll-engine'
import { payrollRunCreateSchema } from '@/lib/payroll-validation'

const { mockSession, mockPrisma } = vi.hoisted(() => {
  const prismaMock: any = {
    payrollRun: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    payslip: {
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    employee: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    companyHoliday: {
      findMany: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    webhookSubscription: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    webhookDeliveryLog: {
      create: vi.fn(),
    },
  }

  return {
    mockSession: vi.fn(),
    mockPrisma: prismaMock,
  }
})

vi.mock('@/lib/auth', () => ({
  auth: () => mockSession(),
}))

vi.mock('@/lib/db', () => ({
  prisma: mockPrisma,
}))

import {
  GET as getPayrollRunsHandler,
  POST as postPayrollRunsHandler,
} from '@/app/api/payroll/runs/route'
import {
  GET as getPayrollRunByIdHandler,
  DELETE as deletePayrollRunHandler,
} from '@/app/api/payroll/runs/[id]/route'
import { POST as postGeneratePayrollHandler } from '@/app/api/payroll/runs/[id]/generate/route'
import { POST as postApprovePayrollHandler } from '@/app/api/payroll/runs/[id]/approve/route'
import { GET as getPayslipsHandler } from '@/app/api/payroll/payslips/route'

function createJsonRequest(url: string, method = 'GET', body?: any): NextRequest {
  const init: RequestInit = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
  }
  return new NextRequest(new URL(url, 'http://localhost:3000'), init)
}

describe('Automated Payroll Engine & Electronic Payslips Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Core Salary, Insurance & Tax Math
  describe('Vietnamese Payroll Calculation Engine', () => {
    it('calculateInsuranceDeductions computes 8% BHXH, 1.5% BHYT, 1% BHTN correctly', () => {
      const res = calculateInsuranceDeductions(10_000_000)
      expect(res.socialInsurance).toBe(800_000)
      expect(res.healthInsurance).toBe(150_000)
      expect(res.unemploymentIns).toBe(100_000)
      expect(res.totalInsurance).toBe(1_050_000)
    })

    it('calculateVietnamesePIT computes progressive 7-bracket personal income tax', () => {
      expect(calculateVietnamesePIT(0)).toBe(0)
      // Bậc 1: 5tr * 5% = 250k
      expect(calculateVietnamesePIT(5_000_000)).toBe(250_000)
      // Bậc 2: 5tr * 5% + 5tr * 10% = 750k
      expect(calculateVietnamesePIT(10_000_000)).toBe(750_000)
      // Bậc 3: 750k + 8tr * 15% = 1.950k
      expect(calculateVietnamesePIT(18_000_000)).toBe(1_950_000)
    })

    it('computeEmployeePayslip calculates prorated salary, OT, insurance, tax, and net salary', () => {
      const result = computeEmployeePayslip({
        baseSalary: 22_000_000,
        insuranceSalary: 10_000_000,
        standardWorkDays: 22,
        actualWorkDays: 20,
        paidLeaveDays: 2, // total 22 paid days -> full 22,000,000
        otHours: 8,       // 1 day OT * 1.5 = 1,500,000
        allowances: 1_000_000,
        bonuses: 0,
      })

      expect(result.proratedSalary).toBe(22_000_000)
      expect(result.otPay).toBe(1_500_000)
      expect(result.grossIncome).toBe(24_500_000)
      expect(result.socialInsurance).toBe(800_000)
      expect(result.healthInsurance).toBe(150_000)
      expect(result.unemploymentIns).toBe(100_000)
      // Taxable = 24,500,000 - 1,050,000 - 11,000,000 = 12,450,000
      // PIT = 250,000 + 500,000 + 2,450,000 * 0.15 = 1,117,500
      expect(result.personalIncomeTax).toBe(1_117_500)
      expect(result.netSalary).toBe(24_500_000 - 1_050_000 - 1_117_500)
    })

    it('generatePayrollRunCode formats code properly', () => {
      expect(generatePayrollRunCode(2026, 5)).toBe('PAY-2026-05')
      expect(generatePayrollRunCode(2026, 12, 'HN')).toBe('PAY-2026-12-HN')
    })
  })

  // 2. Validation
  describe('Zod Validation', () => {
    it('validates payroll run creation payload', () => {
      expect(
        payrollRunCreateSchema.safeParse({
          title: 'Bảng lương Tháng 12/2026',
          month: 12,
          year: 2026,
        }).success
      ).toBe(true)

      expect(
        payrollRunCreateSchema.safeParse({
          title: 'BL',
          month: 13,
          year: 2026,
        }).success
      ).toBe(false)
    })
  })

  // 3. API Endpoints
  describe('Payroll API Routes', () => {
    it('GET /api/payroll/runs blocks EMPLOYEE role (403)', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      const res = await getPayrollRunsHandler(createJsonRequest('/api/payroll/runs'))
      expect(res.status).toBe(403)
    })

    it('POST /api/payroll/runs creates a new DRAFT payroll run', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.payrollRun.findUnique.mockResolvedValue(null)
      mockPrisma.payrollRun.create.mockResolvedValue({
        id: 'run-1',
        code: 'PAY-2026-12',
        title: 'Bảng lương Tháng 12/2026',
        month: 12,
        year: 2026,
        status: PayrollStatus.DRAFT,
      })

      const res = await postPayrollRunsHandler(
        createJsonRequest('/api/payroll/runs', 'POST', {
          title: 'Bảng lương Tháng 12/2026',
          month: 12,
          year: 2026,
        })
      )
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.code).toBe('PAY-2026-12')
    })

    it('POST /api/payroll/runs/[id]/generate computes payslips for active employees', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.payrollRun.findUnique.mockResolvedValue({
        id: 'run-1',
        code: 'PAY-2026-12',
        month: 12,
        year: 2026,
        status: PayrollStatus.DRAFT,
        branchId: null,
      })
      mockPrisma.employee.findMany.mockResolvedValue([
        {
          id: 'emp-1',
          branchId: 'b-1',
          contracts: [{ grossSalary: 20_000_000, insuranceSalary: 10_000_000 }],
          attendanceRecords: Array.from({ length: 20 }).map(() => ({ id: 'att' })),
          leaveRequests: [{ totalDays: 1, leaveType: { isPaid: true } }],
          overtimeRequests: [{ hours: 4 }],
        },
      ])
      mockPrisma.companyHoliday.findMany.mockResolvedValue([])
      mockPrisma.payslip.upsert.mockResolvedValue({ id: 'slip-1' })
      mockPrisma.payrollRun.update.mockResolvedValue({
        id: 'run-1',
        status: PayrollStatus.REVIEWING,
        totalEmployees: 1,
      })

      const res = await postGeneratePayrollHandler(
        createJsonRequest('/api/payroll/runs/run-1/generate', 'POST'),
        { params: Promise.resolve({ id: 'run-1' }) }
      )
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.totalEmployees).toBe(1)
      expect(mockPrisma.payslip.upsert).toHaveBeenCalledTimes(1)
    })

    it('POST /api/payroll/runs/[id]/approve with action PAY publishes payslips and sends notifications', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.payrollRun.findUnique.mockResolvedValue({
        id: 'run-1',
        code: 'PAY-2026-12',
        title: 'Bảng lương Tháng 12/2026',
        month: 12,
        year: 2026,
        status: PayrollStatus.REVIEWING,
        totalEmployees: 1,
        totalGross: 20_000_000,
        totalNet: 18_000_000,
        payslips: [{ employeeId: 'emp-1', netSalary: 18_000_000 }],
      })
      mockPrisma.payrollRun.update.mockResolvedValue({
        id: 'run-1',
        code: 'PAY-2026-12',
        status: PayrollStatus.PAID,
      })

      const res = await postApprovePayrollHandler(
        createJsonRequest('/api/payroll/runs/run-1/approve', 'POST', { action: 'PAY' }),
        { params: Promise.resolve({ id: 'run-1' }) }
      )
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.payrollRun.status).toBe(PayrollStatus.PAID)
      expect(mockPrisma.notification.create).toHaveBeenCalledTimes(1)
    })

    it('GET /api/payroll/payslips allows EMPLOYEE to fetch their own published payslips', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({ id: 'emp-1' })
      mockPrisma.payslip.findMany.mockResolvedValue([
        {
          id: 'slip-1',
          netSalary: 18_000_000,
          payrollRun: {
            code: 'PAY-2026-12',
            status: PayrollStatus.PAID,
          },
        },
      ])

      const res = await getPayslipsHandler(createJsonRequest('/api/payroll/payslips'))
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.items).toHaveLength(1)
      expect(json.data.items[0].netSalary).toBe(18_000_000)
    })

    it('GET & DELETE /api/payroll/runs/[id] work for SUPER_ADMIN', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.payrollRun.findUnique.mockResolvedValue({
        id: 'run-1',
        status: PayrollStatus.DRAFT,
        payslips: [],
      })
      mockPrisma.payrollRun.delete.mockResolvedValue({ id: 'run-1' })

      const getRes = await getPayrollRunByIdHandler(createJsonRequest('/api/payroll/runs/run-1'), {
        params: Promise.resolve({ id: 'run-1' }),
      })
      expect(getRes.status).toBe(200)

      const delRes = await deletePayrollRunHandler(
        createJsonRequest('/api/payroll/runs/run-1', 'DELETE'),
        { params: Promise.resolve({ id: 'run-1' }) }
      )
      expect(delRes.status).toBe(200)
    })
  })
})
