import { useState } from 'react'
import { DashboardLayout } from '../../layouts/DashboardLayout'

/**
 * Temporary preview shell for Módulo 1 (Layout / Sidebar / Header) of the React migration.
 * This route exists only to validate the new layout visually against the legacy dashboard
 * before any business module is migrated. It is intentionally NOT linked from production
 * navigation and does not replace `/dashboard` (still served by the legacy shell).
 */
export function DashboardPreviewPage() {
  const [page, setPage] = useState('dashboard')

  return (
    <DashboardLayout currentPage={page} onNavigate={setPage}>
      <div className="card p-6">
        <h1 className="text-xl font-bold mono mb-2">Preview do novo layout (Módulo 1)</h1>
        <p className="text-sm opacity-70">
          Página selecionada na sidebar: <strong>{page}</strong>
        </p>
        <p className="text-sm opacity-50 mt-3">
          Este ecrã existe apenas para validação visual do layout/sidebar/topbar migrados. Os módulos de
          negócio (Ordens de Trabalho, Clientes, Equipamentos, etc.) ainda vivem em <code>/dashboard</code>{' '}
          e serão migrados um a um.
        </p>
      </div>
    </DashboardLayout>
  )
}
