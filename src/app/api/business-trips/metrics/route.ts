import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { UserRole, TripStatus } from '@prisma/client'

/**
 * GET /api/business-trips/metrics
 * Thống kê tổng quan đơn công tác theo quyền hạn
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const where: any = {}

    if (session.user.role === UserRole.EMPLOYEE) {
      const emp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (!emp) {
        return successResponse({
          totalTrips: 0,
          pendingCount: 0,
          activeCount: 0,
          completedCount: 0,
          totalEstimatedCost: 0,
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

    const trips = await prisma.businessTrip.findMany({
      where,
      select: {
        id: true,
        status: true,
        estimatedCost: true,
        actualCost: true,
      },
    })

    let totalTrips = trips.length
    let pendingCount = 0
    let activeCount = 0
    let completedCount = 0
    let totalEstimatedCost = 0

    trips.forEach((t) => {
      totalEstimatedCost += t.estimatedCost || 0
      if (t.status === TripStatus.PENDING) pendingCount++
      else if (t.status === TripStatus.APPROVED || t.status === TripStatus.IN_PROGRESS) {
        activeCount++
      } else if (t.status === TripStatus.COMPLETED) {
        completedCount++
      }
    })

    return successResponse({
      totalTrips,
      pendingCount,
      activeCount,
      completedCount,
      totalEstimatedCost,
    })
  } catch (error: any) {
    console.error('Error fetching business trip metrics:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải thống kê công tác', 500)
  }
}
