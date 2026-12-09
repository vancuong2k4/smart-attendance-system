'use client'

import React from 'react'
import { Users, Wallet, Banknote, ShieldMinus } from 'lucide-react'

interface PayrollMetricsCardsProps {
  totalEmployees: number
  totalGross: number
  totalNet: number
  totalDeductions: number
  loading?: boolean
}

export function PayrollMetricsCards({
  totalEmployees,
  totalGross,
  totalNet,
  totalDeductions,
  loading = false,
}: PayrollMetricsCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 animate-pulse shadow-sm"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 mb-3" />
            <div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
            <div className="h-3.5 w-20 bg-slate-100 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    )
  }

  const cards = [
    {
      title: 'Nhân sự kỳ lương',
      value: `${totalEmployees.toLocaleString('vi-VN')} NV`,
      icon: Users,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/40',
      desc: 'Tổng số phiếu lương đã tính',
    },
    {
      title: 'Tổng thu nhập (Gross)',
      value: `${Math.round(totalGross).toLocaleString('vi-VN')} ₫`,
      icon: Wallet,
      iconColor: 'text-sky-600 dark:text-sky-400',
      bgColor: 'bg-sky-50 dark:bg-sky-950/40',
      desc: 'Lương công + OT + Phụ cấp',
    },
    {
      title: 'Khấu trừ BHXH & Thuế TNCN',
      value: `${Math.round(totalDeductions).toLocaleString('vi-VN')} ₫`,
      icon: ShieldMinus,
      iconColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      desc: 'BHXH 8%, BHYT 1.5%, BHTN 1%, TNCN',
    },
    {
      title: 'Tổng thực lĩnh (Net)',
      value: `${Math.round(totalNet).toLocaleString('vi-VN')} ₫`,
      icon: Banknote,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      desc: 'Tổng số tiền thực chi trả',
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
              <div className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono truncate">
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
export default PayrollMetricsCards
