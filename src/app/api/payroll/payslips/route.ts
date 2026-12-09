import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { PAYROLL_STATUS_MAP } from '@/lib/payroll-engine'
import { UserRole, PayrollStatus } from '@prisma/client'

/**
 * GET /api/payroll/payslips
 * Lấy danh sách phiếu lương điện tử (Nhân viên xem phiếu lương của chính mình)
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const { searchParams } = new URL(req.url)
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!, 10) : null
    const payrollRunId = searchParams.get('payrollRunId')

    const where: any = {}
    if (payrollRunId) where.payrollRunId = payrollRunId

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (!emp) {
        return successResponse({ items: [] })
      }
      where.employeeId = emp.id
      where.payrollRun = {
        status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] },
        ...(year ? { year } : {}),
      }
    } else if (year) {
      where.payrollRun = { year }
    }

    const payslips = await prisma.payslip.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        payrollRun: {
          select: {
            id: true,
            code: true,
            title: true,
            month: true,
            year: true,
            status: true,
            paidAt: true,
          },
        },
        employee: {
          select: {
            id: true,
            fullName: true,
            employeeCode: true,
            position: true,
            department: { select: { name: true } },
            branch: { select: { name: true } },
          },
        },
      },
    })

    const items = payslips.map((p) => ({
      ...p,
      payrollStatusMeta: p.payrollRun ? PAYROLL_STATUS_MAP[p.payrollRun.status] : null,
    }))

    return successResponse({ items })
  } catch (error: any) {
    console.error('Error fetching payslips:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải danh sách phiếu lương', 500)
  }
}
