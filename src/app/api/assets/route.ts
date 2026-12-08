import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { assetCreateSchema } from '@/lib/asset-validation'
import { ASSET_CATEGORY_MAP, ASSET_STATUS_MAP, getWarrantyStatus } from '@/lib/assets'
import { logAuditEvent } from '@/lib/audit'
import { UserRole, AssetCategory, AssetStatus } from '@prisma/client'

/**
 * GET /api/assets
 * Lấy danh sách tài sản theo phân quyền RBAC và bộ lọc
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')?.trim() || ''
    const category = searchParams.get('category') as AssetCategory | null
    const status = searchParams.get('status') as AssetStatus | null
    const branchId = searchParams.get('branchId')
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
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
          pagination: { total: 0, page: 1, limit, totalPages: 0 },
        })
      }
      where.assignments = {
        some: {
          employeeId: emp.id,
          returnedAt: null,
        },
      }
    } else if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (adminEmp?.branchId) {
        where.OR = [{ branchId: null }, { branchId: adminEmp.branchId }]
      }
    } else if (branchId) {
      where.branchId = branchId
    }

    if (category && Object.values(AssetCategory).includes(category)) {
      where.category = category
    }
    if (status && Object.values(AssetStatus).includes(status)) {
      where.status = status
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { assetCode: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
            { brand: { contains: search, mode: 'insensitive' } },
            { serialNumber: { contains: search, mode: 'insensitive' } },
          ],
        },
      ]
    }

    const [total, rawAssets] = await Promise.all([
      prisma.asset.count({ where }),
      prisma.asset.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { id: true, name: true, code: true } },
          assignments: {
            where: { returnedAt: null },
            take: 1,
            include: {
              employee: {
                select: {
                  id: true,
                  fullName: true,
                  employeeCode: true,
                  position: true,
                },
              },
            },
          },
        },
      }),
    ])

    const items = rawAssets.map((a) => {
      const currentAssignment = a.assignments?.[0] || null
      const warranty = getWarrantyStatus(a.warrantyUntil)

      return {
        id: a.id,
        assetCode: a.assetCode,
        name: a.name,
        category: a.category,
        categoryMeta: ASSET_CATEGORY_MAP[a.category],
        status: a.status,
        statusMeta: ASSET_STATUS_MAP[a.status],
        brand: a.brand,
        model: a.model,
        serialNumber: a.serialNumber,
        purchaseDate: a.purchaseDate instanceof Date ? a.purchaseDate.toISOString() : a.purchaseDate,
        purchasePrice: a.purchasePrice,
        warrantyUntil: a.warrantyUntil instanceof Date ? a.warrantyUntil.toISOString() : a.warrantyUntil,
        warrantyStatus: warranty.status,
        warrantyDaysRemaining: warranty.daysRemaining,
        branchId: a.branchId,
        branch: a.branch,
        notes: a.notes,
        currentAssignment,
        createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : new Date().toISOString(),
      }
    })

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
    console.error('Error fetching assets:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải danh sách tài sản', 500)
  }
}

/**
 * POST /api/assets
 * Tạo mới tài sản vào kho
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
      return errorResponse(ErrorCodes.FORBIDDEN, 'Bạn không có quyền tạo mới tài sản', 403)
    }

    const body = await req.json().catch(() => null)
    if (!body) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Dữ liệu không hợp lệ', 400)
    }

    const validation = assetCreateSchema.safeParse(body)
    if (!validation.success) {
      const firstIssue = validation.error.issues?.[0]
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        firstIssue?.message || 'Dữ liệu tài sản không hợp lệ',
        422,
        validation.error.issues
      )
    }

    const data = validation.data

    if (session.user.role === UserRole.BRANCH_ADMIN) {
      const adminEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { branchId: true },
      })
      if (!adminEmp?.branchId) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Tài khoản quản lý chưa được gán chi nhánh', 403)
      }
      data.branchId = adminEmp.branchId
    }

    const existing = await prisma.asset.findUnique({
      where: { assetCode: data.assetCode.toUpperCase() },
    })
    if (existing) {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        `Mã tài sản "${data.assetCode}" đã tồn tại`,
        409
      )
    }

    const created = await prisma.asset.create({
      data: {
        assetCode: data.assetCode.toUpperCase(),
        name: data.name,
        category: data.category,
        status: data.status,
        brand: data.brand || null,
        model: data.model || null,
        serialNumber: data.serialNumber || null,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
        purchasePrice: data.purchasePrice,
        warrantyUntil: data.warrantyUntil ? new Date(data.warrantyUntil) : null,
        branchId: data.branchId || null,
        notes: data.notes || null,
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    })

    await logAuditEvent({
      userId: session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entity: 'Asset',
      entityId: created.id,
      newData: {
        assetCode: created.assetCode,
        name: created.name,
        category: created.category,
      },
    })

    return successResponse(
      {
        ...created,
        categoryMeta: ASSET_CATEGORY_MAP[created.category],
        statusMeta: ASSET_STATUS_MAP[created.status],
      },
      201
    )
  } catch (error: any) {
    console.error('Error creating asset:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Lỗi khi tạo tài sản mới', 500)
  }
}
