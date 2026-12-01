import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import {
  STATUS_LABELS, labelOf, statusTone, fmtDate, type WorkOrder,
} from '../utils/workspaceFormat'

/**
 * Kanban de Ordens de Trabalho (versão React).
 *
 * Colunas por estado, arrastar não está implementado nesta fase (a escrita de
 * OTs continua no dashboard legado) — a coluna serve para leitura rápida do
 * fluxo, com contagem e cartões compactos. É responsivo: no telemóvel as
 * colunas passam a scroll horizontal com snap.
 */

type Response = { items?: WorkOrder[]; workOrders?: WorkOrder[] }

const COLUMNS: { key: string; label: string; match: (status: string) => boolean }[] = [
  {
    key: 'open',
    label: 'Abertas / Agendadas',
    match: s => ['open', 'scheduled', 'assigned', 'pending', 'draft'].includes(s),
  },
  { key: 'progress', label: 'Em curso', match: s => s === 'in_progress' || s === 'paused' },
  { key: 'done', label: 'Concluídas', match: s => s === 'completed' || s === 'closed' },
  { key: 'cancelled', label: 'Canceladas', match: s => s === 'cancelled' },
]

export function WorkspaceKanbanPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/work-orders')
  const [query, setQuery] = useState('')

  const all = useMemo(() => {
    const raw = data?.items ?? data?.workOrders ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return all
    return all.filter(o =>
      [o.title, o.equipmentName, o.clientName, o.teamName].some(v => (v || '').toLowerCase().includes(q)),
    )
  }, [all, query])

  const grouped = useMemo(() => {
    const map: Record<string, WorkOrder[]> = {}
    COLUMNS.forEach(col => { map[col.key] = [] })
    filtered.forEach(order => {
      const status = (order.status || '').toLowerCase()
      const column = COLUMNS.find(col => col.match(status))
      if (column) map[column.key].push(order)
    })
    // Dentro de cada coluna: mais recentes primeiro, urgências no topo
    COLUMNS.forEach(col => {
      map[col.key].sort((a, b) => {
        const pa = (a.priority || '').toLowerCase() === 'urgent' ? 0 : 1
        const pb = (b.priority || '').toLowerCase() === 'urgent' ? 0 : 1
        if (pa !== pb) return pa - pb
        return new Date(b.scheduledFor || b.createdAt || 0).getTime()
          - new Date(a.scheduledFor || a.createdAt || 0).getTime()
      })
    })
    return map
  }, [filtered])

  return (
    <WorkspaceShell
      title="Kanban de OTs"
      description="Fluxo operacional por estado — as colunas mostram as ordens mais recentes."
      actions={
        <button type="button" className="ws-btn ws-btn-ghost" onClick={reload}>
          <i className="fas fa-rotate-right" aria-hidden="true" /> <span>Atualizar</span>
        </button>
      }
    >
      <div className="ws-toolbar">
        <label className="ws-search">
          <i className="fas fa-magnifying-glass" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Filtrar cartões por título, equipamento, cliente ou equipa…"
            aria-label="Filtrar cartões"
          />
        </label>
        <span className="ws-count">
          {loading ? 'A carregar…' : `${filtered.length} ordens no quadro`}
        </span>
      </div>

      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar as ordens ({error}).
        </div>
      )}

      <div className="ws-kanban">
        {COLUMNS.map(col => {
          const cards = grouped[col.key] || []
          return (
            <section key={col.key} className="ws-kanban-col" aria-label={col.label}>
              <header>
                <span className={`ws-dot ws-dot--${toneForColumn(col.key)}`} aria-hidden="true" />
                <h2>{col.label}</h2>
                <span className="ws-kanban-count">{cards.length}</span>
              </header>

              <div className="ws-kanban-cards">
                {cards.slice(0, 25).map(order => (
                  <article key={order.id} className="ws-kanban-card">
                    <div className="ws-kanban-card-top">
                      <span className={`ws-tag ws-tag--${statusTone(order.status)}`}>
                        {labelOf(STATUS_LABELS, order.status)}
                      </span>
                      <span className="ws-kanban-date">{fmtDate(order.scheduledFor || order.createdAt)}</span>
                    </div>
                    <h3>{order.title || 'Sem título'}</h3>
                    <p>{order.equipmentName || order.clientName || 'Sem equipamento'}</p>
                    {order.teamName && (
                      <footer>
                        <i className="fas fa-users" aria-hidden="true" /> {order.teamName}
                      </footer>
                    )}
                  </article>
                ))}
                {cards.length === 0 && <p className="ws-kanban-empty">Sem cartões.</p>}
                {cards.length > 25 && (
                  <p className="ws-kanban-empty">+{cards.length - 25} ordens nesta coluna</p>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </WorkspaceShell>
  )
}

function toneForColumn(key: string): string {
  if (key === 'progress') return 'info'
  if (key === 'done') return 'ok'
  if (key === 'cancelled') return 'neutral'
  return 'warn'
}
