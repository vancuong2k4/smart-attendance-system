'use client'

import React from 'react'
import {
  Package,
  CheckCircle2,
  UserCheck,
  Wrench,
  DollarSign,
} from 'lucide-react'
import { AssetStatus } from '@prisma/client'

export interface AssetMetricsData {
  totalAssets: number
  availableCount: number
  assignedCount: number
  maintenanceCount: number
  totalValue: number
}

interface AssetMetricsCardsProps {
  metrics?: AssetMetricsData | null
  loading?: boolean
  activeStatusFilter?: string | null
  onFilterStatus?: (status: AssetStatus | null) => void
}

export function AssetMetricsCards({
  metrics,
  loading = false,
  activeStatusFilter,
  onFilterStatus,
}: AssetMetricsCardsProps) {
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
      title: 'Tổng tài sản',
      value: (metrics?.totalAssets ?? 0).toLocaleString('vi-VN'),
      icon: Package,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/40',
      borderColor: 'hover:border-indigo-300 dark:hover:border-indigo-700',
      statusValue: null,
      desc: 'Tất cả thiết bị trong hệ thống',
    },
    {
      title: 'Sẵn sàng cấp phát',
      value: (metrics?.availableCount ?? 0).toLocaleString('vi-VN'),
      icon: CheckCircle2,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      borderColor: 'hover:border-emerald-300 dark:hover:border-emerald-700',
      statusValue: AssetStatus.AVAILABLE,
      desc: 'Đang lưu kho chờ bàn giao',
    },
    {
      title: 'Đang giao nhân viên',
      value: (metrics?.assignedCount ?? 0).toLocaleString('vi-VN'),
      icon: UserCheck,
      iconColor: 'text-sky-600 dark:text-sky-400',
      bgColor: 'bg-sky-50 dark:bg-sky-950/40',
      borderColor: 'hover:border-sky-300 dark:hover:border-sky-700',
      statusValue: AssetStatus.ASSIGNED,
      desc: 'Nhân sự đang quản lý sử dụng',
    },
    {
      title: 'Bảo trì / Thất lạc',
      value: (metrics?.maintenanceCount ?? 0).toLocaleString('vi-VN'),
      icon: Wrench,
      iconColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      borderColor: 'hover:border-amber-300 dark:hover:border-amber-700',
      statusValue: AssetStatus.MAINTENANCE,
      desc: 'Cần sửa chữa hoặc kiểm kê',
    },
    {
      title: 'Tổng giá trị đầu tư',
      value: `${Math.round((metrics?.totalValue ?? 0) / 1000000).toLocaleString('vi-VN')} Tr`,
      icon: DollarSign,
      iconColor: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-50 dark:bg-purple-950/40',
      borderColor: 'hover:border-purple-300 dark:hover:border-purple-700',
      statusValue: null,
      desc: `${(metrics?.totalValue ?? 0).toLocaleString('vi-VN')} ₫`,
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
                : `border-slate-200 dark:border-slate-700 ${card.borderColor}`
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
export default AssetMetricsCards
