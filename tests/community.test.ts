import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { UserRole, AnnouncementCategory, KudosCategory } from '@prisma/client'
import {
  isAnnouncementExpired,
  validateKudosTransfer,
  aggregateTopKudosReceivers,
} from '@/lib/community'
import {
  announcementCreateSchema,
  kudosCreateSchema,
} from '@/lib/community-validation'

const { mockSession, mockPrisma } = vi.hoisted(() => {
  const prismaMock: any = {
    announcement: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    kudos: {
      findMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
    employee: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    webhookSubscription: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    webhookDeliveryLog: {
      create: vi.fn(),
    },
  }

  return {
    mockSession: vi.fn(),
    mockPrisma: prismaMock,
  }
})

vi.mock('@/lib/auth', () => ({
  auth: () => mockSession(),
}))

vi.mock('@/lib/db', () => ({
  prisma: mockPrisma,
}))

import {
  GET as getAnnouncementsHandler,
  POST as postAnnouncementsHandler,
} from '@/app/api/announcements/route'
import {
  GET as getAnnouncementByIdHandler,
  PATCH as patchAnnouncementHandler,
  DELETE as deleteAnnouncementHandler,
} from '@/app/api/announcements/[id]/route'
import {
  GET as getKudosHandler,
  POST as postKudosHandler,
} from '@/app/api/kudos/route'
import { GET as getCommunitySummaryHandler } from '@/app/api/kudos/summary/route'

function createJsonRequest(url: string, method = 'GET', body?: any): NextRequest {
  const init: RequestInit = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
  }
  return new NextRequest(new URL(url, 'http://localhost:3000'), init)
}

describe('Company Announcements & Peer-to-Peer Kudos Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Core Helpers
  describe('Core Community Helpers', () => {
    it('isAnnouncementExpired detects past vs future expiration dates', () => {
      const now = new Date('2026-12-09T00:00:00Z')
      expect(isAnnouncementExpired(null, now)).toBe(false)
      expect(isAnnouncementExpired('2026-12-01T00:00:00Z', now)).toBe(true)
      expect(isAnnouncementExpired('2026-12-31T00:00:00Z', now)).toBe(false)
    })

    it('validateKudosTransfer prevents self-kudos and enforces point range 5-50', () => {
      expect(validateKudosTransfer('emp-1', 'emp-1', 10).valid).toBe(false)
      expect(validateKudosTransfer('emp-1', 'emp-2', 2).valid).toBe(false)
      expect(validateKudosTransfer('emp-1', 'emp-2', 100).valid).toBe(false)
      expect(validateKudosTransfer('emp-1', 'emp-2', 20).valid).toBe(true)
    })

    it('aggregateTopKudosReceivers ranks employees by total points', () => {
      const kudosList = [
        {
          receiverId: 'emp-1',
          points: 10,
          receiver: { id: 'emp-1', fullName: 'Nguyen Van A', employeeCode: 'NV01' },
        },
        {
          receiverId: 'emp-2',
          points: 30,
          receiver: { id: 'emp-2', fullName: 'Tran Thi B', employeeCode: 'NV02' },
        },
        {
          receiverId: 'emp-1',
          points: 25,
          receiver: { id: 'emp-1', fullName: 'Nguyen Van A', employeeCode: 'NV01' },
        },
      ]

      const top = aggregateTopKudosReceivers(kudosList, 5)
      expect(top).toHaveLength(2)
      expect(top[0].employeeId).toBe('emp-1')
      expect(top[0].totalPoints).toBe(35)
      expect(top[0].kudosCount).toBe(2)
      expect(top[1].employeeId).toBe('emp-2')
      expect(top[1].totalPoints).toBe(30)
    })
  })

  // 2. Validation Schemas
  describe('Zod Validation Schemas', () => {
    it('validates announcement and kudos schemas', () => {
      expect(
        announcementCreateSchema.safeParse({
          title: 'Thông báo nghỉ Tết',
          content: 'Công ty nghỉ Tết 7 ngày theo quy định.',
          category: AnnouncementCategory.GENERAL,
          isPinned: true,
        }).success
      ).toBe(true)

      expect(
        kudosCreateSchema.safeParse({
          receiverId: 'emp-2',
          category: KudosCategory.INNOVATION,
          points: 15,
          message: 'Cảm ơn bạn đã tối ưu hệ thống database!',
        }).success
      ).toBe(true)
    })
  })

  // 3. Announcements API
  describe('/api/announcements CRUD', () => {
    it('returns 401 when unauthenticated', async () => {
      mockSession.mockResolvedValue(null)
      const res = await getAnnouncementsHandler(createJsonRequest('/api/announcements'))
      expect(res.status).toBe(401)
    })

    it('GET /api/announcements returns pinned and active announcements', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({ branchId: 'b-1' })
      mockPrisma.announcement.count.mockResolvedValue(1)
      mockPrisma.announcement.findMany.mockResolvedValue([
        {
          id: 'ann-1',
          title: 'Chính sách làm việc Hybrid 2026',
          content: 'Áp dụng từ tháng 12',
          category: AnnouncementCategory.POLICY,
          isPinned: true,
          createdAt: new Date(),
        },
      ])

      const res = await getAnnouncementsHandler(createJsonRequest('/api/announcements'))
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toHaveLength(1)
      expect(json.data.items[0].isPinned).toBe(true)
    })

    it('POST /api/announcements blocks EMPLOYEE (403)', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      const res = await postAnnouncementsHandler(
        createJsonRequest('/api/announcements', 'POST', { title: 'Test' })
      )
      expect(res.status).toBe(403)
    })

    it('POST /api/announcements publishes and notifies employees for HR_MANAGER', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({
        id: 'emp-hr',
        fullName: 'HR Manager',
        branchId: 'b-1',
      })
      mockPrisma.announcement.create.mockResolvedValue({
        id: 'ann-new',
        title: 'Year End Party 2026',
        content: 'Thân mời toàn thể nhân viên tham dự tiệc cuối năm!',
        category: AnnouncementCategory.EVENT,
        isPinned: true,
        branchId: null,
        branch: null,
      })
      mockPrisma.employee.findMany.mockResolvedValue([{ id: 'emp-1' }, { id: 'emp-hr' }])

      const res = await postAnnouncementsHandler(
        createJsonRequest('/api/announcements', 'POST', {
          title: 'Year End Party 2026',
          content: 'Thân mời toàn thể nhân viên tham dự tiệc cuối năm!',
          category: AnnouncementCategory.EVENT,
          isPinned: true,
        })
      )
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(mockPrisma.notification.create).toHaveBeenCalledTimes(1)
    })

    it('GET, PATCH, DELETE /api/announcements/[id] work for SUPER_ADMIN', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.announcement.findUnique.mockResolvedValue({
        id: 'ann-1',
        title: 'Old Title',
        category: AnnouncementCategory.GENERAL,
      })
      mockPrisma.announcement.update.mockResolvedValue({
        id: 'ann-1',
        title: 'New Title',
        category: AnnouncementCategory.GENERAL,
      })
      mockPrisma.announcement.delete.mockResolvedValue({ id: 'ann-1' })

      const getRes = await getAnnouncementByIdHandler(createJsonRequest('/api/announcements/ann-1'), {
        params: Promise.resolve({ id: 'ann-1' }),
      })
      expect(getRes.status).toBe(200)

      const patchRes = await patchAnnouncementHandler(
        createJsonRequest('/api/announcements/ann-1', 'PATCH', { title: 'New Title' }),
        { params: Promise.resolve({ id: 'ann-1' }) }
      )
      expect(patchRes.status).toBe(200)

      const delRes = await deleteAnnouncementHandler(
        createJsonRequest('/api/announcements/ann-1', 'DELETE'),
        { params: Promise.resolve({ id: 'ann-1' }) }
      )
      expect(delRes.status).toBe(200)
    })
  })

  // 4. Kudos & Summary API
  describe('/api/kudos & /api/kudos/summary', () => {
    it('POST /api/kudos sends kudos and triggers notification', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-sender', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique
        .mockResolvedValueOnce({ id: 'emp-sender', fullName: 'Sender', employeeCode: 'NV01' })
        .mockResolvedValueOnce({
          id: 'emp-receiver',
          fullName: 'Receiver',
          employeeCode: 'NV02',
          branchId: 'b-1',
        })

      mockPrisma.kudos.create.mockResolvedValue({
        id: 'k-1',
        senderId: 'emp-sender',
        receiverId: 'emp-receiver',
        category: KudosCategory.TEAMWORK,
        points: 20,
        message: 'Hỗ trợ rất nhiệt tình!',
        isPublic: true,
      })

      const res = await postKudosHandler(
        createJsonRequest('/api/kudos', 'POST', {
          receiverId: 'emp-receiver',
          category: KudosCategory.TEAMWORK,
          points: 20,
          message: 'Hỗ trợ rất nhiệt tình!',
        })
      )
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(mockPrisma.notification.create).toHaveBeenCalled()
    })

    it('POST /api/kudos prevents sending kudos to oneself', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-sender', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({
        id: 'emp-sender',
        fullName: 'Sender',
        employeeCode: 'NV01',
      })

      const res = await postKudosHandler(
        createJsonRequest('/api/kudos', 'POST', {
          receiverId: 'emp-sender',
          category: KudosCategory.TEAMWORK,
          points: 10,
          message: 'Tự khen bản thân',
        })
      )
      expect(res.status).toBe(400)
    })

    it('GET /api/kudos returns kudos feed', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({ id: 'emp-1' })
      mockPrisma.kudos.count.mockResolvedValue(1)
      mockPrisma.kudos.findMany.mockResolvedValue([
        {
          id: 'k-1',
          category: KudosCategory.TEAMWORK,
          points: 10,
          message: 'Great job!',
          createdAt: new Date(),
        },
      ])

      const res = await getKudosHandler(createJsonRequest('/api/kudos'))
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.items).toHaveLength(1)
    })

    it('GET /api/kudos/summary aggregates announcements and top kudos leaderboard', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      mockPrisma.announcement.count
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(2)
      mockPrisma.kudos.findMany.mockResolvedValue([
        {
          receiverId: 'emp-2',
          points: 20,
          receiver: { id: 'emp-2', fullName: 'Top Star', employeeCode: 'NV02' },
        },
      ])

      const res = await getCommunitySummaryHandler(createJsonRequest('/api/kudos/summary'))
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.totalAnnouncements).toBe(5)
      expect(json.data.pinnedAnnouncements).toBe(2)
      expect(json.data.totalPointsThisMonth).toBe(20)
      expect(json.data.topReceivers).toHaveLength(1)
    })
  })
})
