import { useAuth } from '../../hooks/useAuth'
import { NAV_GROUPS, NAV_FOOTER, canAccessPage, type NavItem } from '../../config/dashboardNav'

interface SidebarProps {
  currentPage: string
  onNavigate: (page: string) => void
  onLogout: () => void
}

function initials(name?: string): string {
  if (!name) return 'A'
  return name.trim().charAt(0).toUpperCase() || 'A'
}

function NavRow({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: (page: string) => void }) {
  return (
    <div
      className={`sidebar-item${active ? ' active' : ''}`}
      role="button"
      tabIndex={0}
      id={`nav-${item.page}`}
      style={item.accent ? { color: '#c084fc' } : undefined}
      onClick={() => onNavigate(item.page)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onNavigate(item.page)
        }
      }}
    >
      <i className={`fas ${item.icon}`} />
      <span className="sidebar-label">{item.label}</span>
      {item.badgeId && (
        <span className="ml-auto badge badge-red text-xs" id={item.badgeId} style={{ fontSize: 10 }}>
          0
        </span>
      )}
    </div>
  )
}

export function Sidebar({ currentPage, onNavigate, onLogout }: SidebarProps) {
  const { user } = useAuth()

  return (
    <aside id="app-sidebar">
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center gap-3 justify-between">
          <img
            src="/app/assets/ManuGent_logo.png"
            alt="ManuGent"
            className="brand-logo compact"
            style={{ height: 36, maxWidth: 160 }}
          />
        </div>
      </div>

      <div className="sidebar-user-card">
        <div className="sidebar-user-card__label">Operação</div>
        <div className="sidebar-user-card__row">
          <div className="sidebar-user-avatar" id="sidebar-user-avatar">
            {initials(user?.name)}
          </div>
          <div className="sidebar-user-card__meta">
            <div className="sidebar-user-card__name" id="sidebar-user-name">
              {user?.name || 'Bem-vindo'}
            </div>
            <div className="sidebar-user-card__email" id="sidebar-user-email">
              {user?.email || ''}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV_GROUPS.map((group, gi) => (
          <div key={gi}>
            {group.heading && (
              <div className="mt-4 mb-1 px-2 text-xs text-slate-600 uppercase tracking-wider">{group.heading}</div>
            )}
            {group.items
              .filter((item) => canAccessPage(user?.role, item.page))
              .map((item) => (
                <NavRow key={item.page} item={item} active={currentPage === item.page} onNavigate={onNavigate} />
              ))}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/5">
        {NAV_FOOTER.filter((item) => canAccessPage(user?.role, item.page)).map((item) => (
          <NavRow key={item.page} item={item} active={currentPage === item.page} onNavigate={onNavigate} />
        ))}
        <div className="sidebar-item" style={{ color: '#f87171' }} onClick={onLogout} role="button" tabIndex={0}>
          <i className="fas fa-sign-out-alt" />
          <span className="sidebar-label">Sair</span>
        </div>
      </div>
    </aside>
  )
}
