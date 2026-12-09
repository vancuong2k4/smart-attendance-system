import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { payrollRunUpdateSchema } from '@/lib/payroll-validation'
import { PAYROLL_STATUS_MAP } from '@/lib/payroll-engine'
import { logAuditEvent } from '@/lib/audit'
import { UserRole, PayrollStatus } from '@prisma/client'

/**
 * GET /api/payroll/runs/[id]
 * Lấy chi tiết kỳ lương kèm danh sách tất cả phiếu lương (Payslips)
 */
export async function GET(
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền xem chi tiết kỳ lương', 403)
    }

    const { id } = await params
    const run = await prisma.payrollRun.findUnique({
      where: { id },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        payslips: {
          orderBy: { netSalary: 'desc' },
          include: {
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
        },
      },
    })

    if (!run) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy kỳ lương', 404)
    }

    if (session.user.role === UserRole.BRANCH_ADMIN && run.branchId) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (adminEmp?.branchId !== run.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền xem kỳ lương chi nhánh khác', 403)
      }
    }

    return successResponse({
      ...run,
      statusMeta: PAYROLL_STATUS_MAP[run.status],
    })
  } catch (error: any) {
    console.error('Error fetching payroll run detail:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải chi tiết kỳ lương', 500)
  }
}

/**
 * PATCH /api/payroll/runs/[id]
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const allowedRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.HR_MANAGER]
    if (!allowedRoles.includes(session.user.role as UserRole)) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền cập nhật kỳ lương', 403)
    }

    const { id } = await params
    const existing = await prisma.payrollRun.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy kỳ lương', 404)
    }

    const body = await req.json().catch(() => null)
    const validation = payrollRunUpdateSchema.safeParse(body || {})
    if (!validation.success) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu cập nhật không hợp lệ', 422)
    }

    const updated = await prisma.payrollRun.update({
      where: { id },
      data: validation.data,
    })

    return successResponse({
      ...updated,
      statusMeta: PAYROLL_STATUS_MAP[updated.status],
    })
  } catch (error: any) {
    console.error('Error updating payroll run:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể cập nhật kỳ lương', 500)
  }
}

/**
 * DELETE /api/payroll/runs/[id]
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    if (session.user.role !== UserRole.SUPER_ADMIN) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Chỉ Super Admin mới có quyền xóa kỳ lương', 403)
    }

    const { id } = await params
    const existing = await prisma.payrollRun.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy kỳ lương', 404)
    }

    if (existing.status === PayrollStatus.PAID) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Không thể xóa kỳ lương đã thanh toán', 400)
    }

    await prisma.payrollRun.delete({ where: { id } })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'PayrollRun',
      entityId: id,
      oldData: existing,
    })

    return successResponse({ message: 'Đã xóa kỳ lương thành công', id })
  } catch (error: any) {
    console.error('Error deleting payroll run:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể xóa kỳ lương', 500)
  }
}
