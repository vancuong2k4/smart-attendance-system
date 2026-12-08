import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { UserRole, AssetStatus } from '@prisma/client'

/**
 * GET /api/assets/metrics
 * Thống kê tổng quan tài sản doanh nghiệp
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const { searchParams } = new URL(req.url)
    const branchId = searchParams.get('branchId')

    const where: any = {}

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (!emp) {
        return successResponse({
          totalAssets: 0,
          availableCount: 0,
          assignedCount: 0,
          maintenanceCount: 0,
          totalValue: 0,
        })
      }
      where.assignments = {
        some: { employeeId: emp.id, returnedAt: null },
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

    const assets = await prisma.asset.findMany({
      where,
      select: {
        id: true,
        status: true,
        purchasePrice: true,
      },
    })

    let totalAssets = assets.length
    let availableCount = 0
    let assignedCount = 0
    let maintenanceCount = 0
    let totalValue = 0

    assets.forEach((a) => {
      totalValue += a.purchasePrice || 0
      if (a.status === AssetStatus.AVAILABLE) availableCount++
      else if (a.status === AssetStatus.ASSIGNED) assignedCount++
      else if (a.status === AssetStatus.MAINTENANCE || a.status === AssetStatus.LOST) {
        maintenanceCount++
      }
    })

    return successResponse({
      totalAssets,
      availableCount,
      assignedCount,
      maintenanceCount,
      totalValue,
    })
  } catch (error: any) {
    console.error('Error fetching asset metrics:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải thống kê tài sản', 500)
  }
}
