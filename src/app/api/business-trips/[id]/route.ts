import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { businessTripUpdateSchema } from '@/lib/business-trip-validation'
import { TRIP_STATUS_MAP, calculateTripDurationDays } from '@/lib/business-trips'
import { logAuditEvent } from '@/lib/audit'
import { UserRole, TripStatus } from '@prisma/client'

/**
 * GET /api/business-trips/[id]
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

    const { id } = await params
    const trip = await prisma.businessTrip.findUnique({
      where: { id },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
            employeeCode: true,
            position: true,
            branchId: true,
            branch: { select: { name: true } },
          },
        },
        fieldCheckIns: {
          orderBy: { checkedInAt: 'desc' },
        },
      },
    })

    if (!trip) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy đơn công tác', 404)
    }

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (emp?.id !== trip.employeeId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền xem đơn công tác này', 403)
      }
    }

    return successResponse({
      ...trip,
      statusMeta: TRIP_STATUS_MAP[trip.status],
      durationDays: calculateTripDurationDays(trip.startDate, trip.endDate),
    })
  } catch (error: any) {
    console.error('Error fetching business trip detail:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải chi tiết đơn công tác', 500)
  }
}

/**
 * PATCH /api/business-trips/[id]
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

    const { id } = await params
    const existing = await prisma.businessTrip.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy đơn công tác', 404)
    }

    const body = await req.json().catch(() => null)
    const validation = businessTripUpdateSchema.safeParse(body || {})
    if (!validation.success) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu cập nhật không hợp lệ', 422)
    }

    const updated = await prisma.businessTrip.update({
      where: { id },
      data: validation.data,
    })

    return successResponse({
      ...updated,
      statusMeta: TRIP_STATUS_MAP[updated.status],
    })
  } catch (error: any) {
    console.error('Error updating business trip:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể cập nhật đơn công tác', 500)
  }
}

/**
 * DELETE /api/business-trips/[id]
 * Hủy hoặc xóa đơn công tác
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

    const { id } = await params
    const existing = await prisma.businessTrip.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy đơn công tác', 404)
    }

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (emp?.id !== existing.employeeId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền hủy đơn của người khác', 403)
      }
      if (existing.status !== TripStatus.PENDING) {
        return errorResponse(
          ErrorCodes.VALIDATION_ERROR,
          'Chỉ có thể hủy đơn công tác đang ở trạng thái Chờ duyệt',
          400
        )
      }
    }

    await prisma.businessTrip.delete({ where: { id } })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'BusinessTrip',
      entityId: id,
      oldData: existing,
    })

    return successResponse({ message: 'Đã xóa đơn công tác thành công', id })
  } catch (error: any) {
    console.error('Error deleting business trip:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể xóa đơn công tác', 500)
  }
}
