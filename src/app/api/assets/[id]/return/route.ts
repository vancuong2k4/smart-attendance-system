import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { assetReturnSchema } from '@/lib/asset-validation'
import { logAuditEvent } from '@/lib/audit'
import { UserRole, AssetStatus } from '@prisma/client'

/**
 * POST /api/assets/[id]/return
 * Thu hồi tài sản từ nhân viên đang giữ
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền thu hồi tài sản', 403)
    }

    const { id } = await params
    const asset = await prisma.asset.findUnique({ where: { id } })
    if (!asset) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy tài sản', 404)
    }

    const activeAssignment = await prisma.assetAssignment.findFirst({
      where: {
        assetId: asset.id,
        returnedAt: null,
      },
      orderBy: { assignedAt: 'desc' },
      include: {
        employee: { select: { id: true, fullName: true, employeeCode: true } },
      },
    })

    if (!activeAssignment) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Tài sản này hiện không được cấp phát cho nhân viên nào',
        400
      )
    }

    const body = await req.json().catch(() => ({}))
    const validation = assetReturnSchema.safeParse(body || {})
    if (!validation.success) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        validation.error.issues?.[0]?.message || 'Dữ liệu thu hồi không hợp lệ',
        422
      )
    }

    const data = validation.data

    const updatedAssignment = await prisma.assetAssignment.update({
      where: { id: activeAssignment.id },
      data: {
        returnedAt: data.returnedAt ? new Date(data.returnedAt) : new Date(),
        conditionIn: data.conditionIn || 'Đã kiểm tra, hoạt động tốt',
        notes: data.notes || activeAssignment.notes,
      },
    })

    const nextStatus =
      data.nextStatus === AssetStatus.ASSIGNED ? AssetStatus.AVAILABLE : data.nextStatus

    await prisma.asset.update({
      where: { id: asset.id },
      data: { status: nextStatus },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'AssetAssignment',
      entityId: activeAssignment.id,
      newData: {
        action: 'RETURN_ASSET',
        assetCode: asset.assetCode,
        fromEmployee: activeAssignment.employee.fullName,
        nextStatus,
      },
    })

    return successResponse({
      message: `Đã thu hồi tài sản ${asset.assetCode} từ ${activeAssignment.employee.fullName}`,
      assignment: updatedAssignment,
      status: nextStatus,
    })
  } catch (error: any) {
    console.error('Error returning asset:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi thu hồi tài sản', 500)
  }
}
