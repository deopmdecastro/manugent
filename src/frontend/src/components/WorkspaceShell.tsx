import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/**
 * Shell da área de trabalho React (/workspace).
 *
 * Primeira fase da migração do dashboard legado (public/app/index.html, 1.16 MB
 * num único ficheiro): a navegação, o perfil e o estado de sessão passam a ser
 * componentes React, mantendo o mesmo backend (/api/*).
 */

type NavItem = { to: string; label: string; icon: string; badge?: 'ots' | 'notifications' }

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Operação',
    items: [
      { to: '/workspace', label: 'Visão geral', icon: 'fa-th-large' },
      { to: '/workspace/ots', label: 'Ordens de Trabalho', icon: 'fa-wrench', badge: 'ots' },
      { to: '/workspace/equipment', label: 'Equipamentos', icon: 'fa-microchip' },
      { to: '/workspace/clients', label: 'Clientes', icon: 'fa-briefcase' },
      { to: '/workspace/kanban', label: 'Kanban de OTs', icon: 'fa-table-columns' },
      { to: '/workspace/materials', label: 'Material', icon: 'fa-boxes-stacked' },
    ],
  },
  {
    title: 'Inteligência',
    items: [
      { to: '/workspace/calendar', label: 'Calendário', icon: 'fa-calendar-days' },
      { to: '/ia', label: 'Assistente IA', icon: 'fa-robot' },
      { to: '/workspace/relatorios', label: 'Relatórios', icon: 'fa-chart-line' },
    ],
  },
]

/* Módulos que continuam no dashboard legado (public/app/index.html).
   À medida que são migrados, saem daqui e entram nas SECTIONS acima. */
const LEGACY_PAGES: { label: string; page: string; icon: string }[] = [
  { label: 'Ficheiros', page: 'files', icon: 'fa-folder-open' },
]

export function WorkspaceShell({
  children,
  title,
  description,
  badge,
  actions,
}: {
  children: React.ReactNode
  title: string
  description?: string
  badge?: React.ReactNode
  actions?: React.ReactNode
}) {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  // Fecha a gaveta ao navegar
  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  // Bloqueia o scroll do fundo com a gaveta aberta + fecha com Escape
  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const initials = (user?.name || user?.email || 'U').trim().charAt(0).toUpperCase()
  const roleLabel = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : ''

  return (
    <div className={`ws${menuOpen ? ' ws--menu-open' : ''}`}>
      <a className="ws-skip" href="#ws-main">Saltar para o conteúdo</a>

      <aside className="ws-sidebar" aria-label="Navegação principal">
        <div className="ws-brand">
          <img src="/app/assets/ManuGent_logo.png" alt="ManuGent" height="30" />
          <button
            type="button"
            className="ws-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Fechar menu"
          >
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <div className="ws-user">
          <span className="ws-avatar" aria-hidden="true">{initials}</span>
          <div className="ws-user-copy">
            <strong>{user?.name || 'Utilizador'}</strong>
            <span>{roleLabel}</span>
          </div>
        </div>

        <nav className="ws-nav">
          {SECTIONS.map(section => (
            <div key={section.title} className="ws-nav-section">
              <span className="ws-nav-title">{section.title}</span>
              {section.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/workspace'}
                  className={({ isActive }) => `ws-nav-item${isActive ? ' is-active' : ''}`}
                >
                  <i className={`fas ${item.icon}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}

          <div className="ws-nav-section">
            <span className="ws-nav-title">Mais módulos</span>
            {LEGACY_PAGES.map(item => (
              <a key={item.page} href={`/app/?page=${item.page}`} className="ws-nav-item ws-nav-item--legacy">
                <i className={`fas ${item.icon}`} aria-hidden="true" />
                <span>{item.label}</span>
                <i className="fas fa-arrow-up-right-from-square ws-nav-ext" aria-hidden="true" />
              </a>
            ))}
          </div>
        </nav>

        <NavLink
          to="/workspace/settings"
          className={({ isActive }) => `ws-nav-item ws-nav-item--foot${isActive ? ' is-active' : ''}`}
        >
          <i className="fas fa-gear" aria-hidden="true" />
          <span>Definições</span>
        </NavLink>

        <button type="button" className="ws-logout" onClick={logout}>
          <i className="fas fa-arrow-right-from-bracket" aria-hidden="true" /> Terminar sessão
        </button>
      </aside>

      {menuOpen && <button type="button" className="ws-backdrop" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}

      <div className="ws-main-wrap">
        <header className="ws-topbar">
          <button
            type="button"
            className="ws-burger"
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Abrir menu"
            aria-expanded={menuOpen}
          >
            <i className="fas fa-bars" aria-hidden="true" />
          </button>

          <div className="ws-topbar-title">
            <h1>{title}</h1>
            {description && <p>{description}</p>}
          </div>

          <div className="ws-topbar-actions">
            {actions}
            <Link to="/ia" className="ws-topbar-ai" title="Assistente IA">
              <i className="fas fa-robot" aria-hidden="true" />
              <span>Assistente IA</span>
            </Link>
          </div>
        </header>

        <main id="ws-main" className="ws-content">
          {badge}
          {children}
        </main>
      </div>
    </div>
  )
}
