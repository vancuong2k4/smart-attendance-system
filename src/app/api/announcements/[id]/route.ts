import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { announcementUpdateSchema } from '@/lib/community-validation'
import { ANNOUNCEMENT_CATEGORY_MAP } from '@/lib/community'
import { logAuditEvent } from '@/lib/audit'
import { UserRole } from '@prisma/client'

/**
 * GET /api/announcements/[id]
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
    const announcement = await prisma.announcement.findUnique({
      where: { id },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        author: {
          select: { id: true, fullName: true, employeeCode: true, position: true },
        },
      },
    })

    if (!announcement) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy thông báo', 404)
    }

    return successResponse({
      ...announcement,
      categoryMeta: ANNOUNCEMENT_CATEGORY_MAP[announcement.category],
    })
  } catch (error: any) {
    console.error('Error fetching announcement detail:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải thông báo', 500)
  }
}

/**
 * PATCH /api/announcements/[id]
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

    const allowedRoles: UserRole[] = [
      UserRole.SUPER_ADMIN,
      UserRole.HR_MANAGER,
      UserRole.BRANCH_ADMIN,
    ]
    if (!allowedRoles.includes(session.user.role as UserRole)) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền chỉnh sửa thông báo', 403)
    }

    const { id } = await params
    const existing = await prisma.announcement.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy thông báo', 404)
    }

    if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (existing.branchId !== adminEmp?.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền sửa thông báo chi nhánh khác', 403)
      }
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = announcementUpdateSchema.safeParse(body)
    if (!validation.success) {
      const firstIssue = validation.error.issues?.[0]
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        firstIssue?.message || 'Dữ liệu cập nhật không hợp lệ',
        422,
        validation.error.issues
      )
    }

    const data = validation.data
    const updateData: any = {}

    if (data.title !== undefined) updateData.title = data.title
    if (data.content !== undefined) updateData.content = data.content
    if (data.category !== undefined) updateData.category = data.category
    if (data.isPinned !== undefined) updateData.isPinned = data.isPinned
    if (data.expiresAt !== undefined) {
      updateData.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null
    }
    if (session.user.role !== UserRole.BRANCH_ADMIN && data.branchId !== undefined) {
      updateData.branchId = data.branchId
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: updateData,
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
      entityId: id,
      oldData: existing,
      newData: updated,
    })

    return successResponse({
      ...updated,
      categoryMeta: ANNOUNCEMENT_CATEGORY_MAP[updated.category],
    })
  } catch (error: any) {
    console.error('Error updating announcement:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể cập nhật thông báo', 500)
  }
}

/**
 * DELETE /api/announcements/[id]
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

    const allowedRoles: UserRole[] = [
      UserRole.SUPER_ADMIN,
      UserRole.HR_MANAGER,
      UserRole.BRANCH_ADMIN,
    ]
    if (!allowedRoles.includes(session.user.role as UserRole)) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền xóa thông báo', 403)
    }

    const { id } = await params
    const existing = await prisma.announcement.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy thông báo', 404)
    }

    if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (existing.branchId !== adminEmp?.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền xóa thông báo chi nhánh khác', 403)
      }
    }

    await prisma.announcement.delete({ where: { id } })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'Announcement',
      entityId: id,
      oldData: existing,
    })

    return successResponse({ message: 'Đã xóa thông báo thành công', id })
  } catch (error: any) {
    console.error('Error deleting announcement:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể xóa thông báo', 500)
  }
}
