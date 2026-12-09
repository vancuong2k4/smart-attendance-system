'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Megaphone,
  HeartHandshake,
  Plus,
  Search,
  CheckCircle2,
} from 'lucide-react'
import CommunityMetricsCards, {
  CommunitySummaryData,
} from '@/components/community/CommunityMetricsCards'
import AnnouncementFeed from '@/components/community/AnnouncementFeed'
import KudosWall from '@/components/community/KudosWall'
import AnnouncementFormModal, {
  AnnouncementFormData,
} from '@/components/community/AnnouncementFormModal'
import SendKudosModal from '@/components/community/SendKudosModal'
import { ANNOUNCEMENT_CATEGORY_MAP } from '@/lib/community'

interface BranchOption {
  id: string
  name: string
}

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState<'announcements' | 'kudos'>('announcements')

  const [summary, setSummary] = useState<CommunitySummaryData | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(true)

  const [announcements, setAnnouncements] = useState<any[]>([])
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true)

  const [kudosList, setKudosList] = useState<any[]>([])
  const [loadingKudos, setLoadingKudos] = useState(true)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [branches, setBranches] = useState<BranchOption[]>([])

  // Modals
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false)
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Partial<AnnouncementFormData> | null>(null)
  const [kudosModalOpen, setKudosModalOpen] = useState(false)

  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 5000)
  }

  useEffect(() => {
    fetch('/api/branches')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setBranches(json.data)
        }
      })
      .catch(() => {})
  }, [])

  const loadSummary = useCallback(() => {
    setLoadingSummary(true)
    fetch('/api/kudos/summary')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setSummary(json.data)
        }
      })
      .finally(() => setLoadingSummary(false))
  }, [])

  const loadAnnouncements = useCallback(() => {
    setLoadingAnnouncements(true)
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    if (categoryFilter) params.set('category', categoryFilter)

    fetch(`/api/announcements?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.items) {
          setAnnouncements(json.data.items)
        }
      })
      .finally(() => setLoadingAnnouncements(false))
  }, [search, categoryFilter])

  const loadKudos = useCallback(() => {
    setLoadingKudos(true)
    fetch('/api/kudos?limit=30')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.items) {
          setKudosList(json.data.items)
        }
      })
      .finally(() => setLoadingKudos(false))
  }, [])

  useEffect(() => {
    loadSummary()
    loadAnnouncements()
    loadKudos()
  }, [loadSummary, loadAnnouncements, loadKudos])

  const handleDeleteAnnouncement = async (item: any) => {
    if (!confirm(`Bạn có chắc muốn xóa thông báo "${item.title}"?`)) return
    try {
      const res = await fetch(`/api/announcements/${item.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (json.success) {
        showToast('Đã xóa thông báo thành công')
        loadSummary()
        loadAnnouncements()
      } else {
        alert(json.message || 'Không thể xóa thông báo')
      }
    } catch {
      alert('Lỗi kết nối')
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Bảng Tin Nội Bộ & Khen Thưởng Kudos
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cập nhật thông báo, chính sách công ty và gửi điểm thưởng Kudos ghi nhận đồng nghiệp
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setKudosModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm transition-all"
          >
            <HeartHandshake className="w-4 h-4" />
            Gửi Kudos Đồng Nghiệp
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedAnnouncement(null)
              setAnnouncementModalOpen(true)
            }}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Đăng Thông Báo Mới
          </button>
        </div>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Metrics Cards */}
      <CommunityMetricsCards summary={summary} loading={loadingSummary} />

      {/* Tabs & Filters */}
      <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
          <button
            onClick={() => setActiveTab('announcements')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors ${
              activeTab === 'announcements'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Bảng tin Nội bộ ({announcements.length})
          </button>
          <button
            onClick={() => setActiveTab('kudos')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors ${
              activeTab === 'kudos'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            Bức tường Kudos ({kudosList.length})
          </button>
        </div>

        {activeTab === 'announcements' && (
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm thông báo..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="">-- Tất cả phân loại --</option>
              {Object.entries(ANNOUNCEMENT_CATEGORY_MAP).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Content */}
      {activeTab === 'announcements' ? (
        <AnnouncementFeed
          announcements={announcements}
          loading={loadingAnnouncements}
          canManage={true}
          onEdit={(item) => {
            setSelectedAnnouncement(item)
            setAnnouncementModalOpen(true)
          }}
          onDelete={handleDeleteAnnouncement}
        />
      ) : (
        <KudosWall
          kudosList={kudosList}
          topReceivers={summary?.topReceivers || []}
          loading={loadingKudos}
        />
      )}

      {/* Modals */}
      <AnnouncementFormModal
        isOpen={announcementModalOpen}
        onClose={() => setAnnouncementModalOpen(false)}
        onSuccess={() => {
          showToast('Đã đăng thông báo thành công')
          loadSummary()
          loadAnnouncements()
        }}
        initialData={selectedAnnouncement}
        branches={branches}
      />

      <SendKudosModal
        isOpen={kudosModalOpen}
        onClose={() => setKudosModalOpen(false)}
        onSuccess={() => {
          showToast('Đã gửi điểm thưởng Kudos thành công!')
          loadSummary()
          loadKudos()
        }}
      />
    </div>
  )
}
