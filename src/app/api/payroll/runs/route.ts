import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { payrollRunCreateSchema } from '@/lib/payroll-validation'
import { PAYROLL_STATUS_MAP, generatePayrollRunCode } from '@/lib/payroll-engine'
import { logAuditEvent } from '@/lib/audit'
import { UserRole, PayrollStatus } from '@prisma/client'

/**
 * GET /api/payroll/runs
 * Lấy danh sách các kỳ tính lương (PayrollRun)
 */
export async function GET(req: NextRequest) {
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền xem bảng lương tổng hợp', 403)
    }

    const { searchParams } = new URL(req.url)
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!, 10) : null
    const status = searchParams.get('status') as PayrollStatus | null
    const branchId = searchParams.get('branchId')

    const where: any = {}
    if (year && !isNaN(year)) where.year = year
    if (status && Object.values(PayrollStatus).includes(status)) where.status = status

    if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (adminEmp?.branchId) {
        where.branchId = adminEmp.branchId
      }
    } else if (branchId) {
      where.branchId = branchId
    }

    const runs = await prisma.payrollRun.findMany({
      where,
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    })

    const items = runs.map((r) => ({
      ...r,
      statusMeta: PAYROLL_STATUS_MAP[r.status],
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
      approvedAt: r.approvedAt instanceof Date ? r.approvedAt.toISOString() : r.approvedAt,
      paidAt: r.paidAt instanceof Date ? r.paidAt.toISOString() : r.paidAt,
    }))

    return successResponse({ items })
  } catch (error: any) {
    console.error('Error fetching payroll runs:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải danh sách kỳ lương', 500)
  }
}

/**
 * POST /api/payroll/runs
 * Khởi tạo một kỳ tính lương mới
 */
export async function POST(req: NextRequest) {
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền khởi tạo kỳ lương', 403)
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = payrollRunCreateSchema.safeParse(body)
    if (!validation.success) {
      const firstIssue = validation.error.issues?.[0]
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        firstIssue?.message || 'Dữ liệu kỳ lương không hợp lệ',
        422,
        validation.error.issues
      )
    }

    const data = validation.data

    if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (!adminEmp?.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Tài khoản quản lý chưa được gán chi nhánh', 403)
      }
      data.branchId = adminEmp.branchId
    }

    const baseCode = generatePayrollRunCode(data.year, data.month)
    const existing = await prisma.payrollRun.findUnique({ where: { code: baseCode } })
    const code = existing
      ? generatePayrollRunCode(data.year, data.month, String(Math.floor(100 + Math.random() * 900)))
      : baseCode

    const created = await prisma.payrollRun.create({
      data: {
        code,
        title: data.title,
        month: data.month,
        year: data.year,
        status: PayrollStatus.DRAFT,
        branchId: data.branchId || null,
        createdById: session.user.id,
        notes: data.notes || null,
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'PayrollRun',
      entityId: created.id,
      newData: { code: created.code, title: created.title, month: created.month, year: created.year },
    })

    return successResponse(
      {
        ...created,
        statusMeta: PAYROLL_STATUS_MAP[created.status],
      },
      201
    )
  } catch (error: any) {
    console.error('Error creating payroll run:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi khởi tạo kỳ lương mới', 500)
  }
}
