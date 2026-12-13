import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { fieldCheckInSchema } from '@/lib/business-trip-validation'
import { canCheckInOnTrip, isValidGpsCoordinates } from '@/lib/business-trips'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { TripStatus } from '@prisma/client'

/**
 * POST /api/business-trips/[id]/field-checkin
 * Chấm công lưu động GPS tại địa điểm công tác / gặp khách hàng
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

    const emp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true, fullName: true, branchId: true },
    })

    if (!emp) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Không tìm thấy hồ sơ nhân viên', 400)
    }

    const { id } = await params
    const trip = await prisma.businessTrip.findUnique({ where: { id } })
    if (!trip) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy đơn công tác', 404)
    }

    if (trip.employeeId !== emp.id) {
      return errorResponse(
        ErrorCodes.FORBIDDEN,
        'Bạn chỉ có thể chấm công lưu động trên đơn công tác của chính mình',
        403
      )
    }

    if (!canCheckInOnTrip(trip.status)) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        `Đơn công tác đang ở trạng thái "${trip.status}", cần được phê duyệt trước khi chấm công lưu động`,
        400
      )
    }

    const body = await req.json().catch(() => null)
    const validation = fieldCheckInSchema.safeParse(body || {})
    if (!validation.success) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        validation.error.issues?.[0]?.message || 'Tọa độ GPS không hợp lệ',
        422
      )
    }

    const data = validation.data
    if (!isValidGpsCoordinates(data.latitude, data.longitude)) {
      return errorResponse(ErrorCodes.GPS_REQUIRED, 'Tọa độ GPS không hợp lệ', 400)
    }

    const checkIn = await prisma.fieldCheckIn.create({
      data: {
        tripId: trip.id,
        employeeId: emp.id,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address || null,
        notes: data.notes || null,
      },
    })

    if (trip.status === TripStatus.APPROVED) {
      await prisma.businessTrip.update({
        where: { id: trip.id },
        data: { status: TripStatus.IN_PROGRESS },
      })
    }

    await dispatchWebhookEvent(
      WebhookEvents.BUSINESS_TRIP_UPDATED,
      {
        action: 'FIELD_CHECK_IN',
        tripCode: trip.code,
        employeeName: emp.fullName,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address || trip.destination,
      },
      emp.branchId
    )

    return successResponse(
      {
        message: 'Đã ghi nhận chấm công lưu động GPS thành công!',
        checkIn,
      },
      201
    )
  } catch (error: any) {
    console.error('Error recording field check-in:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi chấm công lưu động', 500)
  }
}
