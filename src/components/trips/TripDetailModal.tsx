'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  Plane,
  MapPin,
  Calendar,
  DollarSign,
  User,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import TripStatusBadge from './TripStatusBadge'

interface TripDetailModalProps {
  isOpen: boolean
  onClose: () => void
  tripId?: string | null
  onActionSuccess?: () => void
}

export function TripDetailModal({
  isOpen,
  onClose,
  tripId,
  onActionSuccess,
}: TripDetailModalProps) {
  const [loading, setLoading] = useState(false)
  const [trip, setTrip] = useState<any | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && tripId) {
      setLoading(true)
      setError(null)
      fetch(`/api/business-trips/${tripId}`)
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data) {
            setTrip(json.data)
          } else {
            setError(json.message || 'Không thể tải chi tiết đơn công tác')
          }
        })
        .catch(() => setError('Lỗi kết nối khi tải chi tiết'))
        .finally(() => setLoading(false))
    }
  }, [isOpen, tripId])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Plane className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {trip ? trip.title : 'Chi tiết Đơn Công Tác'}
              </h2>
              {trip && (
                <p className="text-xs font-mono text-slate-500">
                  Mã đơn: {trip.code}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading && (
            <div className="py-12 text-center text-xs text-slate-500">
              Đang tải thông tin đơn công tác...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>
          )}

          {!loading && !error && trip && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TripStatusBadge status={trip.status} />
                <span className="text-xs text-slate-500 font-medium">
                  Thời lượng: {trip.durationDays} ngày
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-indigo-500" />
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">
                      {trip.employee?.fullName} ({trip.employee?.employeeCode})
                    </div>
                    <div className="text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-3 h-3" />
                      {trip.employee?.branch?.name || 'Toàn công ty'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400">Địa điểm</div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    {trip.destination}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Lịch trình
                  </div>
                  <div>
                    Từ:{' '}
                    <span className="font-semibold">
                      {new Date(trip.startDate).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <div>
                    Đến:{' '}
                    <span className="font-semibold">
                      {new Date(trip.endDate).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  {trip.clientName && (
                    <div>
                      Khách hàng: <span className="font-semibold">{trip.clientName}</span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5" /> Chi phí công tác
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Dự toán:</span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {Number(trip.estimatedCost || 0).toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Thực tế:</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {Number(trip.actualCost || 0).toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                </div>
              </div>

              {trip.purpose && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Mục đích công tác
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {trip.purpose}
                  </p>
                </div>
              )}

              {/* Field GPS Check-in History */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-500" /> Nhật ký Chấm công Lưu động GPS (
                  {trip.fieldCheckIns?.length || 0})
                </h3>

                {!trip.fieldCheckIns || trip.fieldCheckIns.length === 0 ? (
                  <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400">
                    Chưa có lượt chấm công GPS lưu động nào cho chuyến công tác này.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {trip.fieldCheckIns.map((ci: any) => (
                      <div
                        key={ci.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {ci.latitude}, {ci.longitude}
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(ci.checkedInAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        {ci.address && (
                          <div className="text-slate-700 dark:text-slate-300 font-medium">
                            Địa chỉ: {ci.address}
                          </div>
                        )}
                        {ci.notes && (
                          <div className="text-slate-500 italic">&ldquo;{ci.notes}&rdquo;</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border border-slate-300 dark:border-slate-700"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
export default TripDetailModal
