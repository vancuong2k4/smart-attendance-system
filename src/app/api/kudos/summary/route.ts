import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { errorResponse, successResponse, ErrorCodes } from '@/lib/api-response'
import { aggregateTopKudosReceivers } from '@/lib/community'

/**
 * GET /api/kudos/summary
 * Thống kê tổng quan Bảng tin nội bộ & Top nhân viên nhận nhiều Kudos nhất
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse(ErrorCodes.UNAUTHORIZED, 'Vui lòng đăng nhập', 401)
    }

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [totalAnnouncements, pinnedAnnouncements, allKudosMonth] = await Promise.all([
      prisma.announcement.count(),
      prisma.announcement.count({ where: { isPinned: true } }),
      prisma.kudos.findMany({
        where: {
          createdAt: { gte: startOfMonth },
        },
        include: {
          receiver: {
            select: {
              id: true,
              fullName: true,
              employeeCode: true,
              position: true,
            },
          },
        },
      }),
    ])

    const totalKudosCount = allKudosMonth.length
    const totalPointsAwarded = allKudosMonth.reduce((sum, item) => sum + item.points, 0)
    const topReceivers = aggregateTopKudosReceivers(allKudosMonth, 5)

    return successResponse({
      totalAnnouncements,
      pinnedAnnouncements,
      totalKudosThisMonth: totalKudosCount,
      totalPointsThisMonth: totalPointsAwarded,
      topReceivers,
    })
  } catch (error: any) {
    console.error('Error fetching community summary:', error)
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Không thể tải thống kê cộng đồng', 500)
  }
}
