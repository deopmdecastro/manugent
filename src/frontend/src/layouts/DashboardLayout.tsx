import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Sidebar } from '../components/dashboard/Sidebar'
import { Topbar } from '../components/dashboard/Topbar'
import { SIDEBAR_STORAGE_KEY } from '../config/dashboardNav'
import '../styles/dashboard-legacy.css'

interface DashboardLayoutProps {
  currentPage: string
  onNavigate: (page: string) => void
  children: ReactNode
}

function isMobileViewport(): boolean {
  return window.innerWidth <= 768
}

export function DashboardLayout({ currentPage, onNavigate, children }: DashboardLayoutProps) {
  const { logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Restore sidebar collapsed/expanded state from localStorage, same key as the legacy dashboard,
  // so switching between the two shells (during the incremental migration) keeps the preference.
  useEffect(() => {
    let collapsed = false
    try {
      collapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'
    } catch {
      /* ignore */
    }
    document.body.classList.toggle('sidebar-collapsed', collapsed && !isMobileViewport())

    return () => {
      document.body.classList.remove('sidebar-collapsed', 'mobile-menu-open')
    }
  }, [])

  useEffect(() => {
    document.body.classList.toggle('mobile-menu-open', mobileMenuOpen)
  }, [mobileMenuOpen])

  useEffect(() => {
    const handleResize = () => {
      if (!isMobileViewport()) setMobileMenuOpen(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleNavigate = useCallback(
    (page: string) => {
      setMobileMenuOpen(false)
      onNavigate(page)
    },
    [onNavigate],
  )

  return (
    <div id="app-layout">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} onLogout={logout} />
      <div className="mobile-sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} />

      <main id="app-main">
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAI={() => handleNavigate('ai-assistant')}
          onOpenFilters={() => {
            /* wired in a later module, together with the page it filters */
          }}
          onOpenNotifications={() => {
            /* wired in a later module (notifications center) */
          }}
          onOpenSettings={() => handleNavigate('settings')}
          onSearch={() => {
            /* wired in a later module (global search) */
          }}
        />
        <div className="app-content">{children}</div>
      </main>
    </div>
  )
}
