import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { tripApproveSchema } from '@/lib/business-trip-validation'
import { TRIP_STATUS_MAP } from '@/lib/business-trips'
import { logAuditEvent } from '@/lib/audit'
import { createNotification } from '@/lib/notifications'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { UserRole, TripStatus } from '@prisma/client'

/**
 * POST /api/business-trips/[id]/approve
 * Phê duyệt, từ chối hoặc hoàn thành quyết toán đơn công tác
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
      return errorResponse(
        ErrorCodes.FORBIDDEN,
        'Bạn không có quyền phê duyệt đơn công tác',
        403
      )
    }

    const { id } = await params
    const trip = await prisma.businessTrip.findUnique({
      where: { id },
      include: {
        employee: { select: { id: true, fullName: true, branchId: true } },
      },
    })

    if (!trip) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy đơn công tác', 404)
    }

    const body = await req.json().catch(() => null)
    const validation = tripApproveSchema.safeParse(body || {})
    if (!validation.success) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu phê duyệt không hợp lệ', 422)
    }

    const { action, rejectReason, actualCost } = validation.data
    const updateData: any = {}

    if (action === 'APPROVE') {
      updateData.status = TripStatus.APPROVED
      updateData.approvedById = session.user.id
      updateData.approvedAt = new Date()
    } else if (action === 'REJECT') {
      updateData.status = TripStatus.REJECTED
      updateData.rejectReason = rejectReason || 'Không được phê duyệt'
      updateData.approvedById = session.user.id
      updateData.approvedAt = new Date()
    } else if (action === 'COMPLETE') {
      updateData.status = TripStatus.COMPLETED
      if (typeof actualCost === 'number') {
        updateData.actualCost = actualCost
      }
    }

    const updated = await prisma.businessTrip.update({
      where: { id },
      data: updateData,
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'BusinessTrip',
      entityId: trip.id,
      newData: {
        action,
        code: trip.code,
        status: updated.status,
      },
    })

    await createNotification({
      employeeId: trip.employeeId,
      type: `TRIP_${updated.status}`,
      title: `Đơn công tác ${trip.code}: ${TRIP_STATUS_MAP[updated.status].label}`,
      message:
        action === 'REJECT'
          ? `Đơn công tác "${trip.title}" đã bị từ chối. Lý do: ${updateData.rejectReason}`
          : `Đơn công tác "${trip.title}" tại ${trip.destination} đã chuyển sang trạng thái ${TRIP_STATUS_MAP[updated.status].label}.`,
      link: '/business-trips',
    })

    await dispatchWebhookEvent(
      WebhookEvents.BUSINESS_TRIP_UPDATED,
      {
        action,
        tripCode: trip.code,
        employeeName: trip.employee.fullName,
        status: updated.status,
        destination: trip.destination,
      },
      trip.employee.branchId
    )

    return successResponse({
      message: `Đã cập nhật trạng thái đơn ${trip.code} thành ${TRIP_STATUS_MAP[updated.status].label}`,
      trip: {
        ...updated,
        statusMeta: TRIP_STATUS_MAP[updated.status],
      },
    })
  } catch (error: any) {
    console.error('Error approving business trip:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi xử lý đơn công tác', 500)
  }
}
