import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { assetUpdateSchema } from '@/lib/asset-validation'
import { ASSET_CATEGORY_MAP, ASSET_STATUS_MAP, getWarrantyStatus } from '@/lib/assets'
import { logAuditEvent } from '@/lib/audit'
import { UserRole } from '@prisma/client'

/**
 * GET /api/assets/[id]
 * Lấy chi tiết tài sản kèm lịch sử bàn giao / thu hồi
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
    const asset = await prisma.asset.findUnique({
      where: { id },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
                employeeCode: true,
                position: true,
                branch: { select: { name: true } },
              },
            },
          },
        },
      },
    })

    if (!asset) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy tài sản', 404)
    }

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      const isCurrentlyAssigned = asset.assignments?.some(
        (a) => a.employeeId === emp?.id && !a.returnedAt
      )
      if (!isCurrentlyAssigned) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền xem tài sản này', 403)
      }
    } else if (session.user.role === UserRole.BRANCH_ADMIN && asset.branchId) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (adminEmp?.branchId !== asset.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền xem tài sản chi nhánh khác', 403)
      }
    }

    const warranty = getWarrantyStatus(asset.warrantyUntil)

    return successResponse({
      ...asset,
      categoryMeta: ASSET_CATEGORY_MAP[asset.category],
      statusMeta: ASSET_STATUS_MAP[asset.status],
      warrantyStatus: warranty.status,
      warrantyDaysRemaining: warranty.daysRemaining,
    })
  } catch (error: any) {
    console.error('Error fetching asset detail:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải chi tiết tài sản', 500)
  }
}

/**
 * PATCH /api/assets/[id]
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền cập nhật tài sản', 403)
    }

    const { id } = await params
    const existing = await prisma.asset.findUnique({
      where: { id },
    })

    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy tài sản', 404)
    }

    if (session.user.role === UserRole.BRANCH_ADMIN && existing.branchId) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (adminEmp?.branchId !== existing.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Không có quyền sửa tài sản chi nhánh khác', 403)
      }
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = assetUpdateSchema.safeParse(body)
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

    if (data.assetCode !== undefined) updateData.assetCode = data.assetCode.toUpperCase()
    if (data.name !== undefined) updateData.name = data.name
    if (data.category !== undefined) updateData.category = data.category
    if (data.status !== undefined) updateData.status = data.status
    if (data.brand !== undefined) updateData.brand = data.brand
    if (data.model !== undefined) updateData.model = data.model
    if (data.serialNumber !== undefined) updateData.serialNumber = data.serialNumber
    if (data.purchaseDate !== undefined) {
      updateData.purchaseDate = data.purchaseDate ? new Date(data.purchaseDate) : null
    }
    if (data.purchasePrice !== undefined) updateData.purchasePrice = data.purchasePrice
    if (data.warrantyUntil !== undefined) {
      updateData.warrantyUntil = data.warrantyUntil ? new Date(data.warrantyUntil) : null
    }
    if (data.notes !== undefined) updateData.notes = data.notes
    if (session.user.role !== UserRole.BRANCH_ADMIN && data.branchId !== undefined) {
      updateData.branchId = data.branchId
    }

    const updated = await prisma.asset.update({
      where: { id },
      data: updateData,
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'Asset',
      entityId: id,
      oldData: existing,
      newData: updated,
    })

    return successResponse({
      ...updated,
      categoryMeta: ASSET_CATEGORY_MAP[updated.category],
      statusMeta: ASSET_STATUS_MAP[updated.status],
    })
  } catch (error: any) {
    console.error('Error updating asset:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể cập nhật tài sản', 500)
  }
}

/**
 * DELETE /api/assets/[id]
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

    if (session.user.role !== UserRole.SUPER_ADMIN) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Chỉ Super Admin mới có quyền xóa tài sản', 403)
    }

    const { id } = await params
    const existing = await prisma.asset.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Không tìm thấy tài sản', 404)
    }

    await prisma.asset.delete({ where: { id } })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'Asset',
      entityId: id,
      oldData: existing,
    })

    return successResponse({ message: 'Đã xóa tài sản thành công', id })
  } catch (error: any) {
    console.error('Error deleting asset:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể xóa tài sản', 500)
  }
}
