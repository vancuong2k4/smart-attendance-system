import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { UserRole, AssetCategory, AssetStatus } from '@prisma/client'
import { generateAssetCode, getWarrantyStatus } from '@/lib/assets'
import {
  assetCreateSchema,
  assetAssignSchema,
  assetReturnSchema,
} from '@/lib/asset-validation'

const { mockSession, mockPrisma } = vi.hoisted(() => {
  const prismaMock: any = {
    asset: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    assetAssignment: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    employee: {
      findUnique: vi.fn(),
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
  GET as getAssetsHandler,
  POST as postAssetsHandler,
} from '@/app/api/assets/route'
import {
  GET as getAssetByIdHandler,
  PATCH as patchAssetHandler,
  DELETE as deleteAssetHandler,
} from '@/app/api/assets/[id]/route'
import { POST as postAssignAssetHandler } from '@/app/api/assets/[id]/assign/route'
import { POST as postReturnAssetHandler } from '@/app/api/assets/[id]/return/route'
import { GET as getAssetMetricsHandler } from '@/app/api/assets/metrics/route'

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

describe('HR Asset & Equipment Tracking Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Core Logic
  describe('Core Asset Helpers', () => {
    it('generateAssetCode formats code with category prefix and year', () => {
      const code = generateAssetCode(AssetCategory.LAPTOP, 2026)
      expect(code).toMatch(/^LAP-2026-\d{4}$/)

      const cardCode = generateAssetCode(AssetCategory.ACCESS_CARD, 2026)
      expect(cardCode).toMatch(/^CRD-2026-\d{4}$/)
    })

    it('getWarrantyStatus evaluates valid, expiring soon, expired, and no warranty', () => {
      const now = new Date('2026-12-08T00:00:00Z')
      expect(getWarrantyStatus(null, now).status).toBe('NO_WARRANTY')
      expect(getWarrantyStatus('2026-12-01', now).status).toBe('EXPIRED')
      expect(getWarrantyStatus('2026-12-20', now).status).toBe('EXPIRING_SOON')
      expect(getWarrantyStatus('2027-06-01', now).status).toBe('VALID')
    })
  })

  // 2. Validation Schemas
  describe('Zod Validation Schemas', () => {
    it('validates asset creation, assignment, and return payloads', () => {
      expect(
        assetCreateSchema.safeParse({
          assetCode: 'LAP-2026-0001',
          name: 'MacBook Pro M3',
          category: AssetCategory.LAPTOP,
          purchasePrice: 45000000,
        }).success
      ).toBe(true)

      expect(
        assetAssignSchema.safeParse({
          employeeId: 'emp-1',
          conditionOut: 'Mới 100%',
        }).success
      ).toBe(true)

      expect(
        assetReturnSchema.safeParse({
          conditionIn: 'Nguyên vẹn',
          nextStatus: AssetStatus.AVAILABLE,
        }).success
      ).toBe(true)
    })

    it('rejects invalid asset creation payload', () => {
      expect(
        assetCreateSchema.safeParse({
          assetCode: 'A',
          name: 'L',
          category: 'UNKNOWN',
        }).success
      ).toBe(false)
    })
  })

  // 3. API Endpoints: CRUD
  describe('GET & POST /api/assets', () => {
    it('returns 401 when unauthenticated', async () => {
      mockSession.mockResolvedValue(null)
      const req = createJsonRequest('/api/assets')
      const res = await getAssetsHandler(req)
      expect(res.status).toBe(401)
    })

    it('SUPER_ADMIN retrieves paginated assets', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })

      mockPrisma.asset.count.mockResolvedValue(1)
      mockPrisma.asset.findMany.mockResolvedValue([
        {
          id: 'ast-1',
          assetCode: 'LAP-2026-1001',
          name: 'Dell XPS 15',
          category: AssetCategory.LAPTOP,
          status: AssetStatus.AVAILABLE,
          purchasePrice: 35000000,
          assignments: [],
          createdAt: new Date(),
        },
      ])

      const req = createJsonRequest('/api/assets?page=1&limit=10')
      const res = await getAssetsHandler(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toHaveLength(1)
      expect(json.data.items[0].assetCode).toBe('LAP-2026-1001')
    })

    it('rejects POST /api/assets when role is EMPLOYEE (403)', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      const req = createJsonRequest('/api/assets', 'POST', { name: 'Laptop' })
      const res = await postAssetsHandler(req)
      expect(res.status).toBe(403)
    })

    it('creates asset successfully by HR_MANAGER', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.asset.findUnique.mockResolvedValue(null)
      mockPrisma.asset.create.mockResolvedValue({
        id: 'ast-new',
        assetCode: 'LAP-2026-8888',
        name: 'ThinkPad X1 Carbon',
        category: AssetCategory.LAPTOP,
        status: AssetStatus.AVAILABLE,
        purchasePrice: 40000000,
      })

      const req = createJsonRequest('/api/assets', 'POST', {
        assetCode: 'LAP-2026-8888',
        name: 'ThinkPad X1 Carbon',
        category: AssetCategory.LAPTOP,
        purchasePrice: 40000000,
      })
      const res = await postAssetsHandler(req)
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(mockPrisma.asset.create).toHaveBeenCalled()
    })
  })

  // 4. Single Asset & Assign / Return
  describe('/api/assets/[id], assign, return, metrics', () => {
    it('GET /api/assets/[id] returns asset detail with history', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.asset.findUnique.mockResolvedValue({
        id: 'ast-1',
        assetCode: 'LAP-2026-1001',
        name: 'Dell XPS 15',
        category: AssetCategory.LAPTOP,
        status: AssetStatus.AVAILABLE,
        assignments: [],
      })

      const req = createJsonRequest('/api/assets/ast-1')
      const res = await getAssetByIdHandler(req, {
        params: Promise.resolve({ id: 'ast-1' }),
      })
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.assetCode).toBe('LAP-2026-1001')
    })

    it('POST /api/assets/[id]/assign assigns asset and sends notification', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.asset.findUnique.mockResolvedValue({
        id: 'ast-1',
        assetCode: 'LAP-2026-1001',
        name: 'Dell XPS 15',
        status: AssetStatus.AVAILABLE,
      })
      mockPrisma.employee.findUnique.mockResolvedValue({
        id: 'emp-1',
        fullName: 'Nguyen Van A',
        employeeCode: 'NV001',
        branchId: 'b-1',
      })
      mockPrisma.assetAssignment.create.mockResolvedValue({
        id: 'assign-1',
        conditionOut: 'Mới 100%',
        employee: { id: 'emp-1', fullName: 'Nguyen Van A', employeeCode: 'NV001' },
      })
      mockPrisma.asset.update.mockResolvedValue({ id: 'ast-1', status: AssetStatus.ASSIGNED })

      const req = createJsonRequest('/api/assets/ast-1/assign', 'POST', {
        employeeId: 'emp-1',
        conditionOut: 'Mới 100%',
      })
      const res = await postAssignAssetHandler(req, {
        params: Promise.resolve({ id: 'ast-1' }),
      })
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(mockPrisma.asset.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: AssetStatus.ASSIGNED },
        })
      )
      expect(mockPrisma.notification.create).toHaveBeenCalled()
    })

    it('POST /api/assets/[id]/return returns asset to inventory', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.asset.findUnique.mockResolvedValue({
        id: 'ast-1',
        assetCode: 'LAP-2026-1001',
        name: 'Dell XPS 15',
        status: AssetStatus.ASSIGNED,
        branchId: 'b-1',
      })
      mockPrisma.assetAssignment.findFirst.mockResolvedValue({
        id: 'assign-1',
        employee: { id: 'emp-1', fullName: 'Nguyen Van A', employeeCode: 'NV001' },
      })
      mockPrisma.assetAssignment.update.mockResolvedValue({ id: 'assign-1' })
      mockPrisma.asset.update.mockResolvedValue({ id: 'ast-1', status: AssetStatus.AVAILABLE })

      const req = createJsonRequest('/api/assets/ast-1/return', 'POST', {
        conditionIn: 'Nguyên vẹn',
        nextStatus: AssetStatus.AVAILABLE,
      })
      const res = await postReturnAssetHandler(req, {
        params: Promise.resolve({ id: 'ast-1' }),
      })
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.status).toBe(AssetStatus.AVAILABLE)
    })

    it('GET /api/assets/metrics aggregates asset counts and total value', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.asset.findMany.mockResolvedValue([
        { id: '1', status: AssetStatus.AVAILABLE, purchasePrice: 10000000 },
        { id: '2', status: AssetStatus.ASSIGNED, purchasePrice: 25000000 },
        { id: '3', status: AssetStatus.MAINTENANCE, purchasePrice: 5000000 },
      ])

      const req = createJsonRequest('/api/assets/metrics')
      const res = await getAssetMetricsHandler(req)
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.totalAssets).toBe(3)
      expect(json.data.availableCount).toBe(1)
      expect(json.data.assignedCount).toBe(1)
      expect(json.data.maintenanceCount).toBe(1)
      expect(json.data.totalValue).toBe(40000000)
    })

    it('PATCH & DELETE /api/assets/[id] work for SUPER_ADMIN', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.asset.findUnique.mockResolvedValue({ id: 'ast-1', assetCode: 'LAP-1' })
      mockPrisma.asset.update.mockResolvedValue({
        id: 'ast-1',
        name: 'Dell XPS 15 Updated',
        category: AssetCategory.LAPTOP,
        status: AssetStatus.AVAILABLE,
      })
      mockPrisma.asset.delete.mockResolvedValue({ id: 'ast-1' })

      const patchReq = createJsonRequest('/api/assets/ast-1', 'PATCH', {
        name: 'Dell XPS 15 Updated',
      })
      const patchRes = await patchAssetHandler(patchReq, {
        params: Promise.resolve({ id: 'ast-1' }),
      })
      expect(patchRes.status).toBe(200)

      const delReq = createJsonRequest('/api/assets/ast-1', 'DELETE')
      const delRes = await deleteAssetHandler(delReq, {
        params: Promise.resolve({ id: 'ast-1' }),
      })
      expect(delRes.status).toBe(200)
    })
  })
})
