import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { computeEmployeePayslip } from '@/lib/payroll-engine'
import { calculateActualWorkingDaysInMonth } from '@/lib/holidays'
import { getMonthDateRange } from '@/lib/payroll'
import { logAuditEvent } from '@/lib/audit'
import { UserRole, PayrollStatus, ContractStatus, LeaveStatus, OvertimeStatus } from '@prisma/client'

/**
 * POST /api/payroll/runs/[id]/generate
 * Tự động tổng hợp dữ liệu Chấm công, Hợp đồng, OT, Nghỉ phép, Ngày lễ để tính bảng lương
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const allowedRoles: UserRole[] = [
      UserRole.SUPER_ADMIN,
      UserRole.HR_MANAGER,
      UserRole.BRANCH_ADMIN,
    ]
    if (!allowedRoles.includes(session.user.role as UserRole)) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền chạy tính lương tự động', 403)
    }

    const { id } = await params
    const run = await prisma.payrollRun.findUnique({ where: { id } })
    if (!run) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy kỳ lương', 404)
    }

    if (run.status === PayrollStatus.APPROVED || run.status === PayrollStatus.PAID) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Không thể tính toán lại kỳ lương đã khóa sổ hoặc đã thanh toán',
        400
      )
    }

    const { startDate, endDate } = getMonthDateRange(run.year, run.month)

    const employeeWhere: any = { isActive: true }
    if (run.branchId) {
      employeeWhere.branchId = run.branchId
    }

    const [employees, holidays] = await Promise.all([
      prisma.employee.findMany({
        where: employeeWhere,
        include: {
          contracts: {
            where: { status: ContractStatus.ACTIVE },
            orderBy: { startDate: 'desc' },
            take: 1,
          },
          attendanceRecords: {
            where: {
              date: { gte: startDate, lte: endDate },
            },
          },
          leaveRequests: {
            where: {
              status: LeaveStatus.APPROVED,
              startDate: { lte: endDate },
              endDate: { gte: startDate },
            },
            include: { leaveType: { select: { isPaid: true } } },
          },
          overtimeRequests: {
            where: {
              status: OvertimeStatus.APPROVED,
              date: { gte: startDate, lte: endDate },
            },
          },
        },
      }),
      prisma.companyHoliday.findMany({
        where: { year: run.year },
      }),
    ])

    let totalGross = 0
    let totalNet = 0
    let totalDeductions = 0
    const generatedPayslips: any[] = []

    for (const emp of employees) {
      const contract = emp.contracts?.[0]
      const baseSalary = contract?.grossSalary ?? 12_000_000
      const insuranceSalary = contract?.insuranceSalary ?? 5_000_000

      const workDaysSummary = calculateActualWorkingDaysInMonth(
        run.year,
        run.month,
        holidays,
        emp.branchId
      )

      const actualWorkDays = emp.attendanceRecords?.length || 0

      let paidLeaveDays = 0
      emp.leaveRequests?.forEach((lr: any) => {
        if (lr.leaveType?.isPaid !== false) {
          paidLeaveDays += lr.totalDays || 1
        }
      })

      let otHours = 0
      emp.overtimeRequests?.forEach((ot: any) => {
        otHours += ot.hours || 0
      })

      const computed = computeEmployeePayslip({
        baseSalary,
        insuranceSalary,
        standardWorkDays: workDaysSummary.standardWorkDays,
        actualWorkDays: actualWorkDays > 0 ? actualWorkDays : workDaysSummary.actualWorkDays,
        paidLeaveDays,
        otHours,
        allowances: 1_000_000, // Phụ cấp ăn trưa & gửi xe tiêu chuẩn
      })

      const savedPayslip = await prisma.payslip.upsert({
        where: {
          payrollRunId_employeeId: {
            payrollRunId: run.id,
            employeeId: emp.id,
          },
        },
        update: {
          ...computed,
        },
        create: {
          payrollRunId: run.id,
          employeeId: emp.id,
          ...computed,
        },
      })

      totalGross += computed.grossIncome
      totalNet += computed.netSalary
      totalDeductions +=
        computed.socialInsurance +
        computed.healthInsurance +
        computed.unemploymentIns +
        computed.personalIncomeTax +
        computed.otherDeductions

      generatedPayslips.push(savedPayslip)
    }

    const updatedRun = await prisma.payrollRun.update({
      where: { id: run.id },
      data: {
        totalEmployees: generatedPayslips.length,
        totalGross,
        totalNet,
        totalDeductions,
        status: PayrollStatus.REVIEWING,
      },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'PayrollRun',
      entityId: run.id,
      newData: {
        action: 'GENERATE_PAYROLL',
        totalEmployees: generatedPayslips.length,
        totalGross,
        totalNet,
      },
    })

    return successResponse({
      message: `Đã tính toán tự động xong bảng lương cho ${generatedPayslips.length} nhân sự`,
      payrollRun: updatedRun,
      totalEmployees: generatedPayslips.length,
      totalGross,
      totalNet,
    })
  } catch (error: any) {
    console.error('Error generating payroll:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi trong quá trình tính lương tự động', 500)
  }
}
