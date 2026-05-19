import { useState, useEffect, useCallback } from 'react'

interface ClipItem {
  id: number
  type: 'text' | 'image'
  content: string
  pinned: boolean
  created_at: number
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return '刚刚'
  if (mins < 60) return `${mins}分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  return `${days}天前`
}

const API = {
  async getClips(q?: string) {
    const url = q ? `/api/clips?q=${encodeURIComponent(q)}` : '/api/clips'
    const res = await fetch(url)
    return res.json() as Promise<ClipItem[]>
  },
  async copy(id: number) { await fetch(`/api/clips/${id}/copy`, { method: 'POST' }) },
  async pin(id: number) { await fetch(`/api/clips/${id}/pin`, { method: 'PATCH' }) },
  async delete(id: number) { await fetch(`/api/clips/${id}`, { method: 'DELETE' }) },
  async getSettings() { const r = await fetch('/api/settings'); return r.json() as Promise<{ retention_days: string }> },
  async setSettings(settings: Record<string, string>) { await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) }) }
}

export default function App() {
  const [clips, setClips] = useState<ClipItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [retentionDays, setRetentionDays] = useState('3')

  const loadClips = useCallback(async () => {
    const data = await API.getClips(searchQuery || undefined)
    setClips(data)
  }, [searchQuery])

  useEffect(() => {
    API.getSettings().then(s => setRetentionDays(s.retention_days || '3'))
    loadClips()
    const timer = setInterval(loadClips, 1000)
    return () => clearInterval(timer)
  }, [loadClips])

  const handleCopy = async (item: ClipItem) => {
    await API.copy(item.id)
  }

  const handlePin = async (id: number) => {
    await API.pin(id)
    loadClips()
  }

  const handleDelete = async (id: number) => {
    await API.delete(id)
    loadClips()
  }

  const handleRetentionChange = async (days: string) => {
    setRetentionDays(days)
    await API.setSettings({ retention_days: days })
  }

  const sorted = [...clips].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.created_at - a.created_at
  })

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--color-bg)' }}>
      {/* 标题栏 - 拖拽区域 */}
      <div
        className="flex items-center justify-between px-3 shrink-0 cursor-default"
        style={{ height: 36, WebkitAppRegion: 'drag' } as React.CSSProperties}
      ></div>

      {/* 搜索栏 */}
      <div className="px-3 pb-2 shrink-0">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="搜索复制历史..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-8 pr-3 rounded-lg text-sm outline-none transition-colors"
            style={{ background: '#fff', border: '1px solid var(--color-border)', fontSize: 14 }}
            onFocus={(e) => (e.target.style.borderColor = 'var(--color-primary)')}
            onBlur={(e) => (e.target.style.borderColor = 'var(--color-border)')}
          />
        </div>
      </div>

      {/* 卡片列表 */}
      <div className="flex-1 overflow-y-auto px-3">
        {sorted.length === 0 && (
          <div className="flex items-center justify-center h-full" style={{ color: 'var(--color-text-secondary)' }}>
            <div className="text-center">
              <svg className="mx-auto mb-2" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.5">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <p className="text-sm">暂无复制记录</p>
              <p className="text-xs mt-1">复制一段文字或截图试试</p>
            </div>
          </div>
        )}
        {sorted.map((item) => (
          <div
            key={item.id}
            className="mb-2 rounded-lg cursor-pointer transition-colors relative group"
            style={{ background: 'var(--color-card)', padding: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}
            onClick={() => handleCopy(item)}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-primary-light)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--color-card)')}
          >
            <div className="flex items-center justify-between mb-1">
              <span
                className="text-xs px-1.5 py-0.5 rounded"
                style={{ background: item.type === 'text' ? '#E8F0FE' : '#FFF3E0', color: item.type === 'text' ? '#4A90D9' : '#F5A623', fontSize: 11 }}
              >
                {item.type === 'text' ? '文字' : '图片'}
              </span>
              <span style={{ color: 'var(--color-text-secondary)', fontSize: 12 }}>
                {item.pinned && <span style={{ color: 'var(--color-pin)', marginRight: 4 }}>📌</span>}
                {formatTime(item.created_at)}
              </span>
            </div>
            {item.type === 'text' ? (
              <div className="text-sm leading-relaxed line-clamp-3" style={{ wordBreak: 'break-all', color: 'var(--color-text)' }}>
                {item.content}
              </div>
            ) : (
              <div className="rounded overflow-hidden" style={{ maxHeight: 120 }}>
                <img src={item.content} alt="" className="max-w-full max-h-[120px] object-contain" />
              </div>
            )}
            <div className="absolute top-2 right-2 hidden group-hover:flex gap-1">
              <button
                onClick={(e) => { e.stopPropagation(); handlePin(item.id) }}
                className="w-6 h-6 rounded flex items-center justify-center text-xs"
                style={{ background: 'rgba(0,0,0,0.05)', color: item.pinned ? 'var(--color-pin)' : '#999' }}
              >📌</button>
              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(item.id) }}
                className="w-6 h-6 rounded flex items-center justify-center text-xs hover:text-red-500"
                style={{ background: 'rgba(0,0,0,0.05)', color: '#999' }}
              >✕</button>
            </div>
          </div>
        ))}
      </div>

      {/* 底部设置栏 */}
      <div className="shrink-0 flex items-center justify-between px-4" style={{ height: 44, borderTop: '1px solid var(--color-border)', background: '#fff' }}>
        <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>存储期限</span>
        <div className="flex gap-1">
          {['1', '3', '5', '7'].map((d) => (
            <button
              key={d}
              onClick={() => handleRetentionChange(d)}
              className="px-2 py-1 rounded text-xs transition-colors"
              style={{
                background: retentionDays === d ? 'var(--color-primary)' : 'transparent',
                color: retentionDays === d ? '#fff' : 'var(--color-text-secondary)',
                border: retentionDays === d ? 'none' : '1px solid var(--color-border)'
              }}
            >{d}天</button>
          ))}
        </div>
      </div>
    </div>
  )
}
