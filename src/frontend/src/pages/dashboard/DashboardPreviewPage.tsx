import { useEffect, useState } from 'react'
import { useAuth, type Role } from '../../hooks/useAuth'
import { DashboardLayout } from '../../layouts/DashboardLayout'
import { RequireAuth } from '../../components/dashboard/RequireAuth'
import { canAccessPage, NAV_GROUPS, NAV_FOOTER } from '../../config/dashboardNav'
import { DashboardHome } from './DashboardHome'
import { ClientsPage } from './ClientsPage'
import { BuildingsPage } from './BuildingsPage'
import { EquipmentPage } from './EquipmentPage'

const ALL_PAGES = [...NAV_GROUPS.flatMap((g) => g.items), ...NAV_FOOTER]

function getDefaultPageForRole(role: Role): string {
  const first = ALL_PAGES.find((item) => canAccessPage(role, item.page))
  return first?.page || 'dashboard'
}

/**
 * Temporary preview shell for Módulo 1/2 (Layout + Auth) of the React migration.
 * This route exists only to validate the new layout+auth visually against the legacy
 * dashboard before any business module is migrated. It is intentionally NOT linked from
 * production navigation and does not replace `/dashboard` (still served by the legacy shell).
 */
function DashboardPreviewContent() {
  const { user, logout } = useAuth()
  const [page, setPage] = useState('dashboard')

  // Mirrors the legacy applyPermissions() fallback: if the current page isn't allowed
  // for this role, jump to the first page the role can access.
  useEffect(() => {
    if (user && !canAccessPage(user.role, page)) {
      setPage(getDefaultPageForRole(user.role))
    }
  }, [user, page])

  return (
    <DashboardLayout currentPage={page} onNavigate={setPage}>
      {page === 'dashboard' ? (
        <DashboardHome onNavigate={setPage} />
      ) : page === 'clients' ? (
        <ClientsPage />
      ) : page === 'buildings' ? (
        <BuildingsPage />
      ) : page === 'equipment' ? (
        <EquipmentPage />
      ) : (
        <div className="card p-6">
          <h1 className="text-xl font-bold mono mb-2">Preview do novo layout (Módulo 1 + 2)</h1>
          <p className="text-sm opacity-70">
            Sessão: <strong>{user?.name}</strong> ({user?.role}) · Página selecionada: <strong>{page}</strong>
          </p>
          <p className="text-sm opacity-50 mt-3">
            Este ecrã existe apenas para validação visual do layout/sidebar/topbar/autenticação migrados.
            Os módulos de negócio (Ordens de Trabalho, Clientes, Equipamentos, etc.) ainda vivem em{' '}
            <code>/dashboard</code> e serão migrados um a um.
          </p>
          <button className="btn-ghost mt-4" onClick={logout}>
            Sair (testar guard de autenticação)
          </button>
        </div>
      )}
    </DashboardLayout>
  )
}

export function DashboardPreviewPage() {
  return (
    <RequireAuth>
      <DashboardPreviewContent />
    </RequireAuth>
  )
}
