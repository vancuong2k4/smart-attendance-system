import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { announcementCreateSchema } from '@/lib/community-validation'
import { ANNOUNCEMENT_CATEGORY_MAP, isAnnouncementExpired } from '@/lib/community'
import { logAuditEvent } from '@/lib/audit'
import { createNotification } from '@/lib/notifications'
import { dispatchWebhookEvent, WebhookEvents } from '@/lib/webhooks'
import { UserRole, AnnouncementCategory } from '@prisma/client'

/**
 * GET /api/announcements
 * Lấy danh sách thông báo nội bộ (ưu tiên tin ghim, phân quyền theo chi nhánh)
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category') as AnnouncementCategory | null
    const branchId = searchParams.get('branchId')
    const search = searchParams.get('search')?.trim() || ''
    const includeExpired = searchParams.get('includeExpired') === 'true'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const skip = (page - 1) * limit

    const where: any = {}

    if (category && Object.values(AnnouncementCategory).includes(category)) {
      where.category = category
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (session.user.role === UserRole.EMPLOYEE || session.user.role === UserRole.BRANCH_ADMIN) {
      const currentEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (currentEmp?.branchId) {
        where.AND = [
          ...(where.AND || []),
          { OR: [{ branchId: null }, { branchId: currentEmp.branchId }] },
        ]
      }
    } else if (branchId) {
      where.AND = [
        ...(where.AND || []),
        { OR: [{ branchId: null }, { branchId }] },
      ]
    }

    if (!includeExpired) {
      where.AND = [
        ...(where.AND || []),
        { OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] },
      ]
    }

    const [total, rawItems] = await Promise.all([
      prisma.announcement.count({ where }),
      prisma.announcement.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        include: {
          branch: { select: { id: true, name: true, code: true } },
          author: {
            select: {
              id: true,
              fullName: true,
              employeeCode: true,
              position: true,
              avatarUrl: true,
            },
          },
        },
      }),
    ])

    const items = rawItems.map((item) => ({
      ...item,
      categoryMeta: ANNOUNCEMENT_CATEGORY_MAP[item.category],
      isExpired: isAnnouncementExpired(item.expiresAt),
      createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
      expiresAt: item.expiresAt instanceof Date ? item.expiresAt.toISOString() : item.expiresAt,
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
    console.error('Error fetching announcements:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải bảng tin nội bộ', 500)
  }
}

/**
 * POST /api/announcements
 * Đăng thông báo mới lên bảng tin nội bộ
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
      return errorResponse(
        ErrorCodes.FORBIDDEN,
        'Bạn không có quyền đăng thông báo nội bộ',
        403
      )
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = announcementCreateSchema.safeParse(body)
    if (!validation.success) {
      const firstIssue = validation.error.issues?.[0]
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        firstIssue?.message || 'Dữ liệu thông báo không hợp lệ',
        422,
        validation.error.issues
      )
    }

    const data = validation.data

    const authorEmp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true, fullName: true, branchId: true },
    })

    if (!authorEmp) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Tài khoản chưa liên kết hồ sơ nhân viên để đăng thông báo',
        400
      )
    }

    if (session.user.role === UserRole.BRANCH_ADMIN) {
      data.branchId = authorEmp.branchId
    }

    const created = await prisma.announcement.create({
      data: {
        title: data.title,
        content: data.content,
        category: data.category,
        isPinned: data.isPinned,
        branchId: data.branchId || null,
        authorId: authorEmp.id,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        author: {
          select: { id: true, fullName: true, employeeCode: true, position: true },
        },
      },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'Announcement',
      entityId: created.id,
      newData: {
        title: created.title,
        category: created.category,
        isPinned: created.isPinned,
      },
    })

    // Phát thông báo In-App đến nhân viên thuộc phạm vi
    if (prisma?.employee?.findMany) {
      const targetWhere: any = { isActive: true }
      if (created.branchId) targetWhere.branchId = created.branchId
      const targetEmployees = await prisma.employee.findMany({
        where: targetWhere,
        select: { id: true },
      })
      for (const emp of targetEmployees) {
        if (emp.id === authorEmp.id) continue
        await createNotification({
          employeeId: emp.id,
          type: 'ANNOUNCEMENT_PUBLISHED',
          title: `Bảng tin mới: ${created.title}`,
          message: `${authorEmp.fullName} vừa đăng một thông báo mới (${ANNOUNCEMENT_CATEGORY_MAP[created.category].label}).`,
          link: '/community',
        })
      }
    }

    await dispatchWebhookEvent(
      WebhookEvents.ANNOUNCEMENT_PUBLISHED,
      {
        announcementId: created.id,
        title: created.title,
        category: created.category,
        isPinned: created.isPinned,
        authorName: authorEmp.fullName,
        branchName: created.branch?.name || 'Toàn công ty',
      },
      created.branchId
    )

    return successResponse(
      {
        ...created,
        categoryMeta: ANNOUNCEMENT_CATEGORY_MAP[created.category],
      },
      201
    )
  } catch (error: any) {
    console.error('Error creating announcement:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi đăng thông báo', 500)
  }
}
