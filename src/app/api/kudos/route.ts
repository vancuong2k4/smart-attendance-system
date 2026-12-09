import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { kudosCreateSchema } from '@/lib/community-validation'
import { KUDOS_CATEGORY_MAP, validateKudosTransfer } from '@/lib/community'
import { createNotification } from '@/lib/notifications'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { KudosCategory } from '@prisma/client'

/**
 * GET /api/kudos
 * Lấy danh sách feed Kudos công khai (hoặc liên quan tới người dùng)
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category') as KudosCategory | null
    const filter = searchParams.get('filter') // 'received' | 'sent' | 'all'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const skip = (page - 1) * limit

    const currentEmp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    })

    const where: any = {}

    if (category && Object.values(KudosCategory).includes(category)) {
      where.category = category
    }

    if (filter === 'received' && currentEmp) {
      where.receiverId = currentEmp.id
    } else if (filter === 'sent' && currentEmp) {
      where.senderId = currentEmp.id
    } else {
      where.OR = [
        { isPublic: true },
        ...(currentEmp
          ? [{ senderId: currentEmp.id }, { receiverId: currentEmp.id }]
          : []),
      ]
    }

    const [total, rawItems] = await Promise.all([
      prisma.kudos.count({ where }),
      prisma.kudos.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              employeeCode: true,
              position: true,
              avatarUrl: true,
            },
          },
          receiver: {
            select: {
              id: true,
              fullName: true,
              employeeCode: true,
              position: true,
              avatarUrl: true,
              branch: { select: { name: true } },
            },
          },
        },
      }),
    ])

    const items = rawItems.map((k) => ({
      ...k,
      categoryMeta: KUDOS_CATEGORY_MAP[k.category],
      createdAt: k.createdAt instanceof Date ? k.createdAt.toISOString() : k.createdAt,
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
    console.error('Error fetching kudos feed:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải danh sách Kudos', 500)
  }
}

/**
 * POST /api/kudos
 * Gửi điểm thưởng Kudos ghi nhận đồng nghiệp
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const senderEmp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true, fullName: true, employeeCode: true },
    })

    if (!senderEmp) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Tài khoản chưa liên kết hồ sơ nhân viên để gửi Kudos',
        400
      )
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = kudosCreateSchema.safeParse(body)
    if (!validation.success) {
      const firstIssue = validation.error.issues?.[0]
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        firstIssue?.message || 'Dữ liệu Kudos không hợp lệ',
        422,
        validation.error.issues
      )
    }

    const data = validation.data
    const transferCheck = validateKudosTransfer(senderEmp.id, data.receiverId, data.points)
    if (!transferCheck.valid) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, transferCheck.reason!, 400)
    }

    const receiverEmp = await prisma.employee.findUnique({
      where: { id: data.receiverId },
      select: { id: true, fullName: true, employeeCode: true, branchId: true },
    })
    if (!receiverEmp) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy đồng nghiệp được nhận Kudos', 404)
    }

    const created = await prisma.kudos.create({
      data: {
        senderId: senderEmp.id,
        receiverId: receiverEmp.id,
        category: data.category,
        points: data.points,
        message: data.message,
        isPublic: data.isPublic,
      },
      include: {
        sender: {
          select: { id: true, fullName: true, employeeCode: true, position: true },
        },
        receiver: {
          select: { id: true, fullName: true, employeeCode: true, position: true },
        },
      },
    })

    const meta = KUDOS_CATEGORY_MAP[created.category]
    await createNotification({
      employeeId: receiverEmp.id,
      type: 'KUDOS_RECEIVED',
      title: `Bạn nhận được +${created.points} điểm Kudos ${meta.emoji}`,
      message: `${senderEmp.fullName} đã gửi lời khen "${meta.label}": "${created.message}"`,
      link: '/community',
    })

    if (created.isPublic) {
      await dispatchWebhookEvent(
        WebhookEvents.KUDOS_AWARDED,
        {
          kudosId: created.id,
          senderName: senderEmp.fullName,
          receiverName: receiverEmp.fullName,
          category: meta.label,
          points: created.points,
          message: created.message,
        },
        receiverEmp.branchId
      )
    }

    return successResponse(
      {
        ...created,
        categoryMeta: KUDOS_CATEGORY_MAP[created.category],
      },
      201
    )
  } catch (error: any) {
    console.error('Error sending kudos:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi gửi Kudos', 500)
  }
}
