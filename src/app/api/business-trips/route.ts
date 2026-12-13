import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { businessTripCreateSchema } from '@/lib/business-trip-validation'
import {
  TRIP_STATUS_MAP,
  generateTripCode,
  calculateTripDurationDays,
} from '@/lib/business-trips'
import { logAuditEvent } from '@/lib/audit'
import { createNotificationsForRoles } from '@/lib/notifications'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { UserRole, TripStatus } from '@prisma/client'

/**
 * GET /api/business-trips
 * Lấy danh sách đơn công tác theo phân quyền RBAC
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') as TripStatus | null
    const search = searchParams.get('search')?.trim() || ''
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const skip = (page - 1) * limit

    const where: any = {}

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (!emp) {
        return successResponse({
          items: [],
          pagination: { total: 0, page: 1, limit, totalPages: 1 },
        })
      }
      where.employeeId = emp.id
    } else if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (adminEmp?.branchId) {
        where.employee = { branchId: adminEmp.branchId }
      }
    }

    if (status && Object.values(TripStatus).includes(status)) {
      where.status = status
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } },
        { clientName: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [total, rawItems] = await Promise.all([
      prisma.businessTrip.count({ where }),
      prisma.businessTrip.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
              employeeCode: true,
              position: true,
              branch: { select: { id: true, name: true } },
            },
          },
          _count: {
            select: { fieldCheckIns: true },
          },
        },
      }),
    ])

    const items = rawItems.map((t) => ({
      ...t,
      statusMeta: TRIP_STATUS_MAP[t.status],
      durationDays: calculateTripDurationDays(t.startDate, t.endDate),
      checkInCount: t._count?.fieldCheckIns ?? 0,
      startDate: t.startDate instanceof Date ? t.startDate.toISOString() : t.startDate,
      endDate: t.endDate instanceof Date ? t.endDate.toISOString() : t.endDate,
      createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : t.createdAt,
    }))

    return successResponse({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    })
  } catch (error: any) {
    console.error('Error fetching business trips:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải danh sách đơn công tác', 500)
  }
}

/**
 * POST /api/business-trips
 * Nộp đơn đăng ký đi công tác mới
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const emp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true, fullName: true, employeeCode: true, branchId: true },
    })

    if (!emp) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Tài khoản chưa liên kết hồ sơ nhân viên để nộp đơn công tác',
        400
      )
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = businessTripCreateSchema.safeParse(body)
    if (!validation.success) {
      const firstIssue = validation.error.issues?.[0]
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        firstIssue?.message || 'Dữ liệu đơn công tác không hợp lệ',
        422,
        validation.error.issues
      )
    }

    const data = validation.data
    const startDate = new Date(data.startDate)
    const endDate = new Date(data.endDate)

    if (endDate < startDate) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Ngày kết thúc không được nhỏ hơn ngày bắt đầu',
        400
      )
    }

    const code = generateTripCode(startDate)

    const created = await prisma.businessTrip.create({
      data: {
        code,
        employeeId: emp.id,
        title: data.title,
        destination: data.destination,
        clientName: data.clientName || null,
        purpose: data.purpose || null,
        startDate,
        endDate,
        estimatedCost: data.estimatedCost,
        status: TripStatus.PENDING,
      },
      include: {
        employee: {
          select: { id: true, fullName: true, employeeCode: true, branchId: true },
        },
      },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'BusinessTrip',
      entityId: created.id,
      newData: {
        code: created.code,
        title: created.title,
        destination: created.destination,
      },
    })

    await createNotificationsForRoles({
      roles: [UserRole.BRANCH_ADMIN, UserRole.HR_MANAGER, UserRole.SUPER_ADMIN],
      branchId: emp.branchId,
      excludeEmployeeId: emp.id,
      type: 'TRIP_REQUESTED',
      title: `Đơn công tác mới: ${created.code}`,
      message: `${emp.fullName} đăng ký công tác tại "${created.destination}" (${created.title}).`,
      link: '/business-trips',
    })

    await dispatchWebhookEvent(
      WebhookEvents.BUSINESS_TRIP_UPDATED,
      {
        action: 'REQUESTED',
        tripCode: created.code,
        employeeName: emp.fullName,
        destination: created.destination,
        estimatedCost: created.estimatedCost,
      },
      emp.branchId
    )

    return successResponse(
      {
        ...created,
        statusMeta: TRIP_STATUS_MAP[created.status],
        durationDays: calculateTripDurationDays(created.startDate, created.endDate),
      },
      201
    )
  } catch (error: any) {
    console.error('Error creating business trip:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi tạo đơn công tác', 500)
  }
}
