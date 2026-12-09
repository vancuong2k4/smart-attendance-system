'use client'

import React from 'react'
import { HeartHandshake, Trophy, ArrowRight, Calendar } from 'lucide-react'
import { KudosCategoryBadge } from './CommunityBadges'

interface KudosWallProps {
  kudosList: any[]
  topReceivers?: Array<{
    employeeId: string
    fullName: string
    employeeCode: string
    position?: string | null
    totalPoints: number
    kudosCount: number
  }>
  loading?: boolean
}

export function KudosWall({
  kudosList,
  topReceivers = [],
  loading = false,
}: KudosWallProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Columns: Kudos Feed */}
      <div className="lg:col-span-2 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 animate-pulse space-y-3"
            >
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
            </div>
          ))
        ) : kudosList.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-400">
            <HeartHandshake className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Chưa có lượt Kudos nào được trao
            </p>
            <p className="text-xs mt-1">Hãy là người đầu tiên gửi lời cảm ơn tới đồng nghiệp của bạn!</p>
          </div>
        ) : (
          kudosList.map((k) => (
            <div
              key={k.id}
              className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {k.sender?.fullName}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {k.receiver?.fullName}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    ({k.receiver?.employeeCode})
                  </span>
                </div>

                <KudosCategoryBadge category={k.category} points={k.points} />
              </div>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800 italic">
                &ldquo;{k.message}&rdquo;
              </p>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{k.receiver?.branch?.name || 'Toàn công ty'}</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(k.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Right Column: Top Kudos Leaderboard */}
      <div className="space-y-4">
        <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Ngôi sao Kudos Tháng này
              </h3>
              <p className="text-[11px] text-slate-400">Top nhân sự được ghi nhận nhiều nhất</p>
            </div>
          </div>

          {topReceivers.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Chưa có dữ liệu xếp hạng tháng này.
            </div>
          ) : (
            <div className="space-y-3">
              {topReceivers.map((emp, idx) => (
                <div
                  key={emp.employeeId}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        idx === 0
                          ? 'bg-amber-400 text-amber-950'
                          : idx === 1
                            ? 'bg-slate-300 text-slate-800'
                            : idx === 2
                              ? 'bg-orange-300 text-orange-950'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {emp.fullName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {emp.kudosCount} lượt khen • {emp.employeeCode}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono">
                    +{emp.totalPoints} đ
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
export default KudosWall
