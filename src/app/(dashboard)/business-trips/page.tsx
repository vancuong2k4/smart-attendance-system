'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Plane,
  Plus,
  Search,
  Eye,
  MapPin,
  CheckCircle2,
  XCircle,
  Award,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { TripStatus } from '@prisma/client'
import TripMetricsCards, { TripMetricsData } from '@/components/trips/TripMetricsCards'
import TripStatusBadge from '@/components/trips/TripStatusBadge'
import TripFormModal from '@/components/trips/TripFormModal'
import FieldCheckInModal from '@/components/trips/FieldCheckInModal'
import TripDetailModal from '@/components/trips/TripDetailModal'
import { TRIP_STATUS_MAP } from '@/lib/business-trips'

export default function BusinessTripsPage() {
  const [trips, setTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  })

  const [metrics, setMetrics] = useState<TripMetricsData | null>(null)
  const [loadingMetrics, setLoadingMetrics] = useState(true)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [checkInModalOpen, setCheckInModalOpen] = useState(false)
  const [selectedTripForCheckIn, setSelectedTripForCheckIn] = useState<any | null>(null)

  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [detailTripId, setDetailTripId] = useState<string | null>(null)

  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 5000)
  }

  const loadMetrics = useCallback(() => {
    setLoadingMetrics(true)
    fetch('/api/business-trips/metrics')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) setMetrics(json.data)
      })
      .finally(() => setLoadingMetrics(false))
  }, [])

  const loadTrips = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('page', pagination.page.toString())
    params.set('limit', pagination.limit.toString())
    if (search.trim()) params.set('search', search.trim())
    if (statusFilter) params.set('status', statusFilter)

    fetch(`/api/business-trips?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setTrips(json.data.items || [])
          setPagination((prev) => ({
            ...prev,
            total: json.data.pagination?.total ?? 0,
            totalPages: json.data.pagination?.totalPages ?? 1,
          }))
        }
      })
      .finally(() => setLoading(false))
  }, [pagination.page, pagination.limit, search, statusFilter])

  useEffect(() => {
    loadMetrics()
    loadTrips()
  }, [loadMetrics, loadTrips])

  const handleAction = async (tripId: string, action: 'APPROVE' | 'REJECT' | 'COMPLETE') => {
    let rejectReason = ''
    if (action === 'REJECT') {
      rejectReason = prompt('Nhập lý do từ chối đơn công tác:') || 'Không phù hợp kế hoạch'
    }

    const res = await fetch(`/api/business-trips/${tripId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, rejectReason }),
    })
    const json = await res.json()
    if (json.success) {
      showToast(json.data?.message || 'Đã cập nhật trạng thái đơn công tác')
      loadMetrics()
      loadTrips()
    } else {
      alert(json.message || 'Thao tác thất bại')
    }
  }

  const handleDelete = async (trip: any) => {
    if (!confirm(`Bạn có chắc muốn xóa đơn công tác ${trip.code}?`)) return
    const res = await fetch(`/api/business-trips/${trip.id}`, { method: 'DELETE' })
    const json = await res.json()
    if (json.success) {
      showToast(`Đã xóa đơn ${trip.code}`)
      loadMetrics()
      loadTrips()
    } else {
      alert(json.message || 'Không thể xóa đơn công tác')
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Plane className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Quản lý Công tác & Chấm công Lưu động
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đăng ký lịch trình công tác, phê duyệt dự toán và chấm công GPS tại điểm gặp khách hàng
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFormModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Đăng Ký Công Tác Mới
        </button>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Metrics */}
      <TripMetricsCards
        metrics={metrics}
        loading={loadingMetrics}
        activeStatusFilter={statusFilter}
        onFilterStatus={(st) => {
          setStatusFilter(st || '')
          setPagination((prev) => ({ ...prev, page: 1 }))
        }}
      />

      {/* Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPagination((prev) => ({ ...prev, page: 1 }))
            }}
            placeholder="Tìm theo mã đơn, tiêu đề, địa điểm, khách hàng..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPagination((prev) => ({ ...prev, page: 1 }))
          }}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          <option value="">-- Tất cả trạng thái --</option>
          {Object.entries(TRIP_STATUS_MAP).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-4">Mã Đơn</th>
                <th className="py-3.5 px-4">Nhân sự & Địa điểm</th>
                <th className="py-3.5 px-4">Thời gian</th>
                <th className="py-3.5 px-4">Dự toán</th>
                <th className="py-3.5 px-4">Check-in GPS</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-40 mb-1" />
                      <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-28" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-28" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-20" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-12" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-full w-24" />
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : trips.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Plane className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                      Chưa có đơn công tác nào
                    </p>
                  </td>
                </tr>
              ) : (
                trips.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-750/50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      <button
                        onClick={() => {
                          setDetailTripId(t.id)
                          setDetailModalOpen(true)
                        }}
                        className="hover:underline text-left"
                      >
                        {t.code}
                      </button>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {t.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {t.employee?.fullName} • {t.destination}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div>
                        {new Date(t.startDate).toLocaleDateString('vi-VN')} →{' '}
                        {new Date(t.endDate).toLocaleDateString('vi-VN')}
                      </div>
                      <div className="text-[11px] text-slate-400">({t.durationDays} ngày)</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {t.estimatedCost ? `${t.estimatedCost.toLocaleString('vi-VN')} ₫` : '—'}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {t.checkInCount || 0} lượt
                    </td>

                    <td className="py-3.5 px-4">
                      <TripStatusBadge status={t.status} />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setDetailTripId(t.id)
                            setDetailModalOpen(true)
                          }}
                          title="Xem chi tiết"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {(t.status === TripStatus.APPROVED ||
                          t.status === TripStatus.IN_PROGRESS) && (
                          <button
                            onClick={() => {
                              setSelectedTripForCheckIn(t)
                              setCheckInModalOpen(true)
                            }}
                            title="Chấm công GPS lưu động"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 font-semibold"
                          >
                            <MapPin className="w-4 h-4" />
                          </button>
                        )}

                        {t.status === TripStatus.PENDING && (
                          <>
                            <button
                              onClick={() => handleAction(t.id, 'APPROVE')}
                              title="Phê duyệt"
                              className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleAction(t.id, 'REJECT')}
                              title="Từ chối"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        {t.status === TripStatus.IN_PROGRESS && (
                          <button
                            onClick={() => handleAction(t.id, 'COMPLETE')}
                            title="Hoàn thành chuyến công tác"
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50"
                          >
                            <Award className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => handleDelete(t)}
                          title="Xóa"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
          <div>
            Hiển thị <span className="font-semibold">{trips.length}</span> /{' '}
            <span className="font-semibold">{pagination.total}</span> đơn công tác
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
              }
              disabled={pagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium">
              Trang {pagination.page} / {pagination.totalPages || 1}
            </span>
            <button
              onClick={() =>
                setPagination((prev) => ({
                  ...prev,
                  page: Math.min(pagination.totalPages, prev.page + 1),
                }))
              }
              disabled={pagination.page >= pagination.totalPages}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <TripFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSuccess={() => {
          showToast('Đã nộp đơn công tác thành công!')
          loadMetrics()
          loadTrips()
        }}
      />

      <FieldCheckInModal
        isOpen={checkInModalOpen}
        onClose={() => setCheckInModalOpen(false)}
        onSuccess={() => {
          showToast('Đã ghi nhận chấm công lưu động GPS!')
          loadMetrics()
          loadTrips()
        }}
        trip={selectedTripForCheckIn}
      />

      <TripDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        tripId={detailTripId}
      />
    </div>
  )
}
