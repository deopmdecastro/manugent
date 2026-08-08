import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'

interface TopbarProps {
  onOpenMobileMenu: () => void
  onOpenAI: () => void
  onOpenFilters: () => void
  onOpenNotifications: () => void
  onOpenSettings: () => void
  onSearch: (value: string) => void
}

function initials(name?: string): string {
  if (!name) return 'J'
  return name.trim().charAt(0).toUpperCase() || 'J'
}

export function Topbar({
  onOpenMobileMenu,
  onOpenAI,
  onOpenFilters,
  onOpenNotifications,
  onOpenSettings,
  onSearch,
}: TopbarProps) {
  const { user } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')

  return (
    <div className="app-topbar flex items-center justify-between px-6 py-3 border-b border-white/5 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <button className="mobile-menu-btn" onClick={onOpenMobileMenu} aria-label="Abrir menu">
          <i className="fas fa-bars" />
        </button>
        <button className="btn-primary global-ai-button" onClick={onOpenAI}>
          <i className="fas fa-robot" /> Assistente IA ManuGent
        </button>
        <div className="topbar-search" id="topbar-search-wrap">
          <button
            className="btn-ghost topbar-icon-btn"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Pesquisar"
          >
            <i className="fas fa-search" />
          </button>
          <input
            type="text"
            id="global-search-input"
            className="topbar-search-input"
            placeholder="Pesquisar..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value)
              onSearch(e.target.value)
            }}
            onBlur={() => {
              if (!searchValue) setSearchOpen(false)
            }}
            style={searchOpen ? undefined : undefined}
          />
          {searchValue && (
            <button
              className="btn-ghost topbar-icon-btn topbar-search-clear"
              onClick={() => {
                setSearchValue('')
                onSearch('')
              }}
              aria-label="Limpar pesquisa"
            >
              <i className="fas fa-times" />
            </button>
          )}
        </div>
        <button className="btn-ghost topbar-icon-btn" onClick={onOpenFilters} aria-label="Filtros">
          <i className="fas fa-filter" />
        </button>
      </div>
      <div className="flex items-center gap-3">
        <button
          className="btn-ghost topbar-icon-btn"
          style={{ position: 'relative' }}
          onClick={onOpenNotifications}
          aria-label="Notificações"
        >
          <i className="fas fa-bell" />
          <span className="notif-dot hidden" id="notification-dot" />
          <span className="notif-count hidden" id="notification-count">
            0
          </span>
        </button>
        <div
          className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-sm font-bold cursor-pointer"
          id="user-avatar"
          onClick={onOpenSettings}
        >
          {initials(user?.name)}
        </div>
      </div>
    </div>
  )
}
