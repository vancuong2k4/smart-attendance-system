import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { UserRole, TripStatus } from '@prisma/client'
import {
  generateTripCode,
  calculateTripDurationDays,
  isValidGpsCoordinates,
  canCheckInOnTrip,
} from '@/lib/business-trips'
import {
  businessTripCreateSchema,
  fieldCheckInSchema,
} from '@/lib/business-trip-validation'

const { mockSession, mockPrisma } = vi.hoisted(() => {
  const prismaMock: any = {
    businessTrip: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    fieldCheckIn: {
      create: vi.fn(),
    },
    employee: {
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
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
  GET as getTripsHandler,
  POST as postTripsHandler,
} from '@/app/api/business-trips/route'
import {
  GET as getTripByIdHandler,
  DELETE as deleteTripHandler,
} from '@/app/api/business-trips/[id]/route'
import { POST as postApproveTripHandler } from '@/app/api/business-trips/[id]/approve/route'
import { POST as postFieldCheckInHandler } from '@/app/api/business-trips/[id]/field-checkin/route'
import { GET as getTripMetricsHandler } from '@/app/api/business-trips/metrics/route'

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

describe('Business Trips & Field GPS Attendance Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Core Helpers
  describe('Core Business Trip Helpers', () => {
    it('generateTripCode formats code properly', () => {
      const code = generateTripCode(new Date('2026-12-13'))
      expect(code).toMatch(/^TRIP-202612-\d{4}$/)
    })

    it('calculateTripDurationDays calculates inclusive days', () => {
      expect(calculateTripDurationDays('2026-12-13', '2026-12-13')).toBe(1)
      expect(calculateTripDurationDays('2026-12-13', '2026-12-15')).toBe(3)
      expect(calculateTripDurationDays('2026-12-15', '2026-12-13')).toBe(0)
    })

    it('isValidGpsCoordinates validates latitude and longitude bounds', () => {
      expect(isValidGpsCoordinates(21.0285, 105.8544)).toBe(true)
      expect(isValidGpsCoordinates(95, 105)).toBe(false)
      expect(isValidGpsCoordinates(21, -200)).toBe(false)
    })

    it('canCheckInOnTrip allows only APPROVED or IN_PROGRESS trips', () => {
      expect(canCheckInOnTrip(TripStatus.PENDING)).toBe(false)
      expect(canCheckInOnTrip(TripStatus.REJECTED)).toBe(false)
      expect(canCheckInOnTrip(TripStatus.APPROVED)).toBe(true)
      expect(canCheckInOnTrip(TripStatus.IN_PROGRESS)).toBe(true)
    })
  })

  // 2. Validation
  describe('Zod Validation Schemas', () => {
    it('validates business trip and field check-in schemas', () => {
      expect(
        businessTripCreateSchema.safeParse({
          title: 'Triển khai dự án tại Đà Nẵng',
          destination: 'TP. Đà Nẵng',
          startDate: '2026-12-15',
          endDate: '2026-12-18',
          estimatedCost: 5_000_000,
        }).success
      ).toBe(true)

      expect(
        fieldCheckInSchema.safeParse({
          latitude: 16.0544,
          longitude: 108.2022,
          address: 'Quận Hải Châu, Đà Nẵng',
        }).success
      ).toBe(true)
    })
  })

  // 3. API Endpoints
  describe('Business Trip API Routes', () => {
    it('returns 401 when unauthenticated', async () => {
      mockSession.mockResolvedValue(null)
      const res = await getTripsHandler(createJsonRequest('/api/business-trips'))
      expect(res.status).toBe(401)
    })

    it('POST /api/business-trips creates trip request and notifies managers', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({
        id: 'emp-1',
        fullName: 'Nguyen Van A',
        employeeCode: 'NV01',
        branchId: 'b-1',
      })
      mockPrisma.businessTrip.create.mockResolvedValue({
        id: 'trip-1',
        code: 'TRIP-202612-1001',
        title: 'Gặp khách hàng ABC',
        destination: 'TP.HCM',
        startDate: new Date('2026-12-15'),
        endDate: new Date('2026-12-17'),
        estimatedCost: 4_000_000,
        status: TripStatus.PENDING,
      })

      const res = await postTripsHandler(
        createJsonRequest('/api/business-trips', 'POST', {
          title: 'Gặp khách hàng ABC',
          destination: 'TP.HCM',
          startDate: '2026-12-15',
          endDate: '2026-12-17',
          estimatedCost: 4_000_000,
        })
      )
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.code).toBe('TRIP-202612-1001')
    })

    it('POST /api/business-trips/[id]/approve approves trip and notifies employee', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-hr', role: UserRole.HR_MANAGER },
      })
      mockPrisma.businessTrip.findUnique.mockResolvedValue({
        id: 'trip-1',
        code: 'TRIP-202612-1001',
        title: 'Gặp khách hàng ABC',
        destination: 'TP.HCM',
        employeeId: 'emp-1',
        employee: { id: 'emp-1', fullName: 'Nguyen Van A', branchId: 'b-1' },
      })
      mockPrisma.businessTrip.update.mockResolvedValue({
        id: 'trip-1',
        code: 'TRIP-202612-1001',
        status: TripStatus.APPROVED,
      })

      const res = await postApproveTripHandler(
        createJsonRequest('/api/business-trips/trip-1/approve', 'POST', { action: 'APPROVE' }),
        { params: Promise.resolve({ id: 'trip-1' }) }
      )
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.trip.status).toBe(TripStatus.APPROVED)
      expect(mockPrisma.notification.create).toHaveBeenCalled()
    })

    it('POST /api/business-trips/[id]/field-checkin records GPS check-in and moves trip to IN_PROGRESS', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-emp', role: UserRole.EMPLOYEE },
      })
      mockPrisma.employee.findUnique.mockResolvedValue({
        id: 'emp-1',
        fullName: 'Nguyen Van A',
        branchId: 'b-1',
      })
      mockPrisma.businessTrip.findUnique.mockResolvedValue({
        id: 'trip-1',
        code: 'TRIP-202612-1001',
        employeeId: 'emp-1',
        destination: 'TP.HCM',
        status: TripStatus.APPROVED,
      })
      mockPrisma.fieldCheckIn.create.mockResolvedValue({
        id: 'ci-1',
        latitude: 10.7769,
        longitude: 106.7009,
      })
      mockPrisma.businessTrip.update.mockResolvedValue({
        id: 'trip-1',
        status: TripStatus.IN_PROGRESS,
      })

      const res = await postFieldCheckInHandler(
        createJsonRequest('/api/business-trips/trip-1/field-checkin', 'POST', {
          latitude: 10.7769,
          longitude: 106.7009,
          address: 'Quận 1, TP.HCM',
          notes: 'Đã đến văn phòng đối tác',
        }),
        { params: Promise.resolve({ id: 'trip-1' }) }
      )
      const json = await res.json()

      expect(res.status).toBe(201)
      expect(json.success).toBe(true)
      expect(mockPrisma.businessTrip.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: TripStatus.IN_PROGRESS },
        })
      )
    })

    it('GET /api/business-trips/metrics aggregates trip counts and costs', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.businessTrip.findMany.mockResolvedValue([
        { id: '1', status: TripStatus.PENDING, estimatedCost: 2_000_000 },
        { id: '2', status: TripStatus.IN_PROGRESS, estimatedCost: 5_000_000 },
        { id: '3', status: TripStatus.COMPLETED, estimatedCost: 3_000_000 },
      ])

      const res = await getTripMetricsHandler(createJsonRequest('/api/business-trips/metrics'))
      const json = await res.json()

      expect(res.status).toBe(200)
      expect(json.data.totalTrips).toBe(3)
      expect(json.data.pendingCount).toBe(1)
      expect(json.data.activeCount).toBe(1)
      expect(json.data.completedCount).toBe(1)
      expect(json.data.totalEstimatedCost).toBe(10_000_000)
    })

    it('GET & DELETE /api/business-trips/[id] work properly', async () => {
      mockSession.mockResolvedValue({
        user: { id: 'usr-admin', role: UserRole.SUPER_ADMIN },
      })
      mockPrisma.businessTrip.findUnique.mockResolvedValue({
        id: 'trip-1',
        status: TripStatus.PENDING,
        startDate: new Date('2026-12-15'),
        endDate: new Date('2026-12-16'),
        fieldCheckIns: [],
      })
      mockPrisma.businessTrip.delete.mockResolvedValue({ id: 'trip-1' })

      const getRes = await getTripByIdHandler(createJsonRequest('/api/business-trips/trip-1'), {
        params: Promise.resolve({ id: 'trip-1' }),
      })
      expect(getRes.status).toBe(200)

      const delRes = await deleteTripHandler(
        createJsonRequest('/api/business-trips/trip-1', 'DELETE'),
        { params: Promise.resolve({ id: 'trip-1' }) }
      )
      expect(delRes.status).toBe(200)
    })
  })
})
