'use client'

import React from 'react'
import { Plane, Clock, MapPin, CheckCircle2, DollarSign } from 'lucide-react'
import { TripStatus } from '@prisma/client'

export interface TripMetricsData {
  totalTrips: number
  pendingCount: number
  activeCount: number
  completedCount: number
  totalEstimatedCost: number
}

interface TripMetricsCardsProps {
  metrics?: TripMetricsData | null
  loading?: boolean
  activeStatusFilter?: string | null
  onFilterStatus?: (status: TripStatus | null) => void
}

export function TripMetricsCards({
  metrics,
  loading = false,
  activeStatusFilter,
  onFilterStatus,
}: TripMetricsCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 animate-pulse shadow-sm"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 mb-3" />
            <div className="h-6 w-16 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
            <div className="h-3.5 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    )
  }

  const cards = [
    {
      title: 'Tổng đơn công tác',
      value: (metrics?.totalTrips ?? 0).toLocaleString('vi-VN'),
      icon: Plane,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/40',
      statusValue: null,
      desc: 'Tất cả kế hoạch công tác',
    },
    {
      title: 'Chờ phê duyệt',
      value: (metrics?.pendingCount ?? 0).toLocaleString('vi-VN'),
      icon: Clock,
      iconColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      statusValue: TripStatus.PENDING,
      desc: 'Cần quản lý xem xét duyệt',
    },
    {
      title: 'Đang công tác / Đã duyệt',
      value: (metrics?.activeCount ?? 0).toLocaleString('vi-VN'),
      icon: MapPin,
      iconColor: 'text-sky-600 dark:text-sky-400',
      bgColor: 'bg-sky-50 dark:bg-sky-950/40',
      statusValue: TripStatus.IN_PROGRESS,
      desc: 'Cho phép chấm công GPS lưu động',
    },
    {
      title: 'Đã hoàn thành',
      value: (metrics?.completedCount ?? 0).toLocaleString('vi-VN'),
      icon: CheckCircle2,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      statusValue: TripStatus.COMPLETED,
      desc: 'Đã quyết toán công tác phí',
    },
    {
      title: 'Dự toán công tác phí',
      value: `${Math.round((metrics?.totalEstimatedCost ?? 0) / 1000000).toLocaleString('vi-VN')} Tr`,
      icon: DollarSign,
      iconColor: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-50 dark:bg-purple-950/40',
      statusValue: null,
      desc: `${(metrics?.totalEstimatedCost ?? 0).toLocaleString('vi-VN')} ₫`,
      isMetricOnly: true,
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon
        const isSelected = activeStatusFilter === card.statusValue && !card.isMetricOnly

        return (
          <div
            key={idx}
            onClick={() => {
              if (!card.isMetricOnly && onFilterStatus) {
                onFilterStatus(card.statusValue)
              }
            }}
            className={`p-4 bg-white dark:bg-slate-800 rounded-xl border transition-all duration-200 shadow-sm ${
              card.isMetricOnly ? 'cursor-default' : 'cursor-pointer'
            } ${
              isSelected
                ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.bgColor} ${card.iconColor}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                {card.value}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {card.title}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                {card.desc}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
export default TripMetricsCards
