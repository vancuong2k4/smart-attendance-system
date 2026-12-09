import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { PAYROLL_STATUS_MAP } from '@/lib/payroll-engine'
import { logAuditEvent } from '@/lib/audit'
import { createNotification } from '@/lib/notifications'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { UserRole, PayrollStatus } from '@prisma/client'

/**
 * POST /api/payroll/runs/[id]/approve
 * Phê duyệt khóa sổ (APPROVED) hoặc Chi trả & Phát hành phiếu lương (PAID)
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

    const allowedRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.HR_MANAGER]
    if (!allowedRoles.includes(session.user.role as UserRole)) {
      return errorResponse(
        ErrorCodes.FORBIDDEN,
        'Chỉ Super Admin hoặc HR Manager mới có quyền phê duyệt & chi trả bảng lương',
        403
      )
    }

    const { id } = await params
    const run = await prisma.payrollRun.findUnique({
      where: { id },
      include: {
        payslips: {
          include: {
            employee: { select: { id: true, fullName: true, branchId: true } },
          },
        },
      },
    })

    if (!run) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy kỳ lương', 404)
    }

    const body = await req.json().catch(() => ({}))
    const targetStatus: PayrollStatus =
      body?.action === 'PAY' ? PayrollStatus.PAID : PayrollStatus.APPROVED

    if (run.status === PayrollStatus.PAID) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Kỳ lương này đã được chi trả', 400)
    }

    const updateData: any = {
      status: targetStatus,
    }

    if (targetStatus === PayrollStatus.APPROVED) {
      updateData.approvedById = session.user.id
      updateData.approvedAt = new Date()
    } else if (targetStatus === PayrollStatus.PAID) {
      if (!run.approvedAt) {
        updateData.approvedById = session.user.id
        updateData.approvedAt = new Date()
      }
      updateData.paidAt = new Date()
    }

    const updated = await prisma.payrollRun.update({
      where: { id },
      data: updateData,
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'PayrollRun',
      entityId: run.id,
      newData: {
        action: targetStatus === PayrollStatus.PAID ? 'PAY_AND_PUBLISH' : 'APPROVE_PAYROLL',
        code: run.code,
        status: targetStatus,
      },
    })

    if (targetStatus === PayrollStatus.PAID) {
      // Phát thông báo In-App đến từng nhân viên có phiếu lương
      for (const slip of run.payslips || []) {
        await createNotification({
          employeeId: slip.employeeId,
          type: 'PAYSLIP_PUBLISHED',
          title: `Phiếu lương tháng ${run.month}/${run.year} đã phát hành`,
          message: `Lương thực lĩnh của bạn kỳ ${run.code}: ${Math.round(slip.netSalary).toLocaleString('vi-VN')} ₫. Nhấn để xem chi tiết phiếu lương.`,
          link: '/payroll',
        })
      }

      await dispatchWebhookEvent(
        WebhookEvents.PAYROLL_PUBLISHED,
        {
          payrollRunId: run.id,
          code: run.code,
          title: run.title,
          month: run.month,
          year: run.year,
          totalEmployees: run.totalEmployees,
          totalGross: run.totalGross,
          totalNet: run.totalNet,
        },
        run.branchId
      )
    }

    return successResponse({
      message:
        targetStatus === PayrollStatus.PAID
          ? `Đã chi trả và phát hành phiếu lương kỳ ${run.code}`
          : `Đã phê duyệt và khóa sổ kỳ lương ${run.code}`,
      payrollRun: {
        ...updated,
        statusMeta: PAYROLL_STATUS_MAP[updated.status],
      },
    })
  } catch (error: any) {
    console.error('Error approving payroll run:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi phê duyệt bảng lương', 500)
  }
}
