'use client'

import React from 'react'
import { Megaphone, Pin, HeartHandshake, Sparkles } from 'lucide-react'

export interface CommunitySummaryData {
  totalAnnouncements: number
  pinnedAnnouncements: number
  totalKudosThisMonth: number
  totalPointsThisMonth: number
  topReceivers?: Array<{
    employeeId: string
    fullName: string
    employeeCode: string
    position?: string | null
    totalPoints: number
    kudosCount: number
  }>
}

export function CommunityMetricsCards({
  summary,
  loading = false,
}: {
  summary?: CommunitySummaryData | null
  loading?: boolean
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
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
      title: 'Thông báo nội bộ',
      value: summary?.totalAnnouncements ?? 0,
      icon: Megaphone,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/40',
      desc: 'Tổng số bản tin đã phát hành',
    },
    {
      title: 'Tin tức đang ghim',
      value: summary?.pinnedAnnouncements ?? 0,
      icon: Pin,
      iconColor: 'text-rose-600 dark:text-rose-400',
      bgColor: 'bg-rose-50 dark:bg-rose-950/40',
      desc: 'Thông báo quan trọng ưu tiên',
    },
    {
      title: 'Lượt Kudos tháng này',
      value: summary?.totalKudosThisMonth ?? 0,
      icon: HeartHandshake,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      desc: 'Lời cảm ơn đồng nghiệp gửi trao',
    },
    {
      title: 'Tổng điểm Kudos đã trao',
      value: summary?.totalPointsThisMonth ?? 0,
      icon: Sparkles,
      iconColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      desc: 'Điểm ghi nhận đóng góp tháng này',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon
        return (
          <div
            key={idx}
            className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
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
                {card.value.toLocaleString('vi-VN')}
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
export default CommunityMetricsCards
