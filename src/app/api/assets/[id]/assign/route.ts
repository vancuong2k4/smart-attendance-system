import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { assetAssignSchema } from '@/lib/asset-validation'
import { logAuditEvent } from '@/lib/audit'
import { createNotification } from '@/lib/notifications'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { UserRole, AssetStatus } from '@prisma/client'

/**
 * POST /api/assets/[id]/assign
 * Bàn giao tài sản cho nhân viên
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền bàn giao tài sản', 403)
    }

    const { id } = await params
    const asset = await prisma.asset.findUnique({ where: { id } })
    if (!asset) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy tài sản', 404)
    }

    if (asset.status !== AssetStatus.AVAILABLE) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        `Tài sản đang ở trạng thái "${asset.status}", chỉ có thể bàn giao khi ở trạng thái Sẵn sàng (AVAILABLE)`,
        400
      )
    }

    const body = await req.json().catch(() => null)
    const validation = assetAssignSchema.safeParse(body || {})
    if (!validation.success) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        validation.error.issues?.[0]?.message || 'Dữ liệu bàn giao không hợp lệ',
        422
      )
    }

    const data = validation.data
    const employee = await prisma.employee.findUnique({
      where: { id: data.employeeId },
      select: { id: true, fullName: true, employeeCode: true, branchId: true },
    })

    if (!employee) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy nhân viên', 404)
    }

    const assignment = await prisma.assetAssignment.create({
      data: {
        assetId: asset.id,
        employeeId: employee.id,
        assignedAt: data.assignedAt ? new Date(data.assignedAt) : new Date(),
        conditionOut: data.conditionOut || 'Hoạt động bình thường',
        notes: data.notes || null,
        assignedById: session.user.id,
      },
      include: {
        employee: {
          select: { id: true, fullName: true, employeeCode: true },
        },
      },
    })

    await prisma.asset.update({
      where: { id: asset.id },
      data: { status: AssetStatus.ASSIGNED },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'AssetAssignment',
      entityId: assignment.id,
      newData: {
        assetCode: asset.assetCode,
        employeeName: employee.fullName,
        employeeCode: employee.employeeCode,
      },
    })

    await createNotification({
      employeeId: employee.id,
      type: 'ASSET_ASSIGNED',
      title: 'Bàn giao tài sản / thiết bị mới',
      message: `Bạn vừa được bàn giao tài sản "${asset.name}" (Mã: ${asset.assetCode}). Tình trạng: ${assignment.conditionOut}.`,
      link: '/assets',
    })

    await dispatchWebhookEvent(
      WebhookEvents.ASSET_ASSIGNED,
      {
        action: 'ASSIGN',
        assetId: asset.id,
        assetCode: asset.assetCode,
        assetName: asset.name,
        employeeId: employee.id,
        employeeName: employee.fullName,
        employeeCode: employee.employeeCode,
        condition: assignment.conditionOut,
      },
      employee.branchId
    )

    return successResponse(
      {
        message: `Đã bàn giao tài sản ${asset.assetCode} cho ${employee.fullName}`,
        assignment,
      },
      201
    )
  } catch (error: any) {
    console.error('Error assigning asset:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi bàn giao tài sản', 500)
  }
}
