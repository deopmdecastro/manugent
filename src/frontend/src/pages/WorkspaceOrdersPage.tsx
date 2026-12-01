import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import {
  STATUS_LABELS, TYPE_LABELS, labelOf, statusTone, fmtDate, type WorkOrder,
} from '../utils/workspaceFormat'

/**
 * Lista de Ordens de Trabalho (versão React).
 *
 * Substitui a tabela do dashboard legado: pesquisa, filtro por estado,
 * ordenação por coluna e paginação — tudo do lado do cliente sobre
 * /api/work-orders (997 registos no seed) para manter a resposta instantânea.
 */

type Response = { items?: WorkOrder[]; workOrders?: WorkOrder[] }

type SortKey = 'date' | 'title' | 'status' | 'priority'

const PAGE_SIZE = 12

const PRIORITY_ORDER: Record<string, number> = {
  urgent: 0, urgent_high: 0, critical: 0, high: 1, alta: 1, normal: 2, medium: 2, low: 3, baixa: 3,
}

const PRIORITY_LABELS: Record<string, string> = {
  urgent: 'Urgente', critical: 'Crítica', high: 'Alta', normal: 'Média', medium: 'Média', low: 'Baixa',
}

export function WorkspaceOrdersPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/work-orders')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'date', dir: -1 })
  const [page, setPage] = useState(0)

  const all = useMemo(() => {
    const raw = data?.items ?? data?.workOrders ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const statusOptions = useMemo(() => {
    const set = new Set(all.map(o => (o.status || '').toLowerCase()).filter(Boolean))
    return ['all', ...Array.from(set).sort()]
  }, [all])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = all.filter(order => {
      if (status !== 'all' && (order.status || '').toLowerCase() !== status) return false
      if (!q) return true
      return [order.title, order.equipmentName, order.clientName, order.teamName, order.supervisorName]
        .some(v => (v || '').toLowerCase().includes(q))
    })

    const dir = sort.dir
    return [...rows].sort((a, b) => {
      switch (sort.key) {
        case 'title':
          return dir * (a.title || '').localeCompare(b.title || '', 'pt')
        case 'status':
          return dir * (a.status || '').localeCompare(b.status || '', 'pt')
        case 'priority':
          return dir * ((PRIORITY_ORDER[(a.priority || '').toLowerCase()] ?? 9) - (PRIORITY_ORDER[(b.priority || '').toLowerCase()] ?? 9))
        default: {
          const da = new Date(a.scheduledFor || a.createdAt || 0).getTime()
          const db = new Date(b.scheduledFor || b.createdAt || 0).getTime()
          return dir * (da - db)
        }
      }
    })
  }, [all, query, status, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const rows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  const toggleSort = (key: SortKey) => {
    setSort(prev => (prev.key === key ? { key, dir: prev.dir === 1 ? -1 : 1 } : { key, dir: key === 'date' ? -1 : 1 }))
    setPage(0)
  }

  const sortIcon = (key: SortKey) =>
    sort.key === key ? (sort.dir === 1 ? 'fa-arrow-up-short-wide' : 'fa-arrow-down-wide-short') : 'fa-sort'

  return (
    <WorkspaceShell
      title="Ordens de Trabalho"
      description="Intervenções preventivas, corretivas e pedidos — com o estado em tempo real."
      actions={
        <>
          <button type="button" className="ws-btn ws-btn-ghost" onClick={reload}>
            <i className="fas fa-rotate-right" aria-hidden="true" /> <span>Atualizar</span>
          </button>
          <a className="ws-btn ws-btn-primary" href="/app/?page=ots">
            <i className="fas fa-plus" aria-hidden="true" /> <span>Nova OT</span>
          </a>
        </>
      }
    >
      <div className="ws-toolbar">
        <label className="ws-search">
          <i className="fas fa-magnifying-glass" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => { setQuery(e.target.value); setPage(0) }}
            placeholder="Pesquisar por título, equipamento, cliente ou equipa…"
            aria-label="Pesquisar ordens de trabalho"
          />
        </label>

        <label className="ws-select">
          <span>Estado</span>
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}>
            {statusOptions.map(key => (
              <option key={key} value={key}>
                {key === 'all' ? 'Todos' : labelOf(STATUS_LABELS, key)}
              </option>
            ))}
          </select>
        </label>

        <span className="ws-count">
          {loading ? 'A carregar…' : `${filtered.length} de ${all.length} ordens`}
        </span>
      </div>

      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar as ordens ({error}).
        </div>
      )}

      <div className="ws-card ws-card--table">
        <div className="ws-table-scroll">
          <table className="ws-table">
            <thead>
              <tr>
                <th>
                  <button type="button" className="ws-th" onClick={() => toggleSort('title')}>
                    Ordem <i className={`fas ${sortIcon('title')}`} aria-hidden="true" />
                  </button>
                </th>
                <th>Equipamento</th>
                <th>Tipo</th>
                <th>
                  <button type="button" className="ws-th" onClick={() => toggleSort('priority')}>
                    Prioridade <i className={`fas ${sortIcon('priority')}`} aria-hidden="true" />
                  </button>
                </th>
                <th>
                  <button type="button" className="ws-th" onClick={() => toggleSort('status')}>
                    Estado <i className={`fas ${sortIcon('status')}`} aria-hidden="true" />
                  </button>
                </th>
                <th>Equipa</th>
                <th>
                  <button type="button" className="ws-th" onClick={() => toggleSort('date')}>
                    Data <i className={`fas ${sortIcon('date')}`} aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(order => {
                const tone = statusTone(order.status)
                return (
                  <tr key={order.id}>
                    <td>
                      <a className="ws-table-title" href={`/app/?page=ots`}>{order.title || 'Sem título'}</a>
                      <span className="ws-table-sub">{order.clientName || 'Sem cliente'}</span>
                    </td>
                    <td>{order.equipmentName || '—'}</td>
                    <td>{labelOf(TYPE_LABELS, order.type) || '—'}</td>
                    <td>
                      <span className={`ws-tag ws-tag--${priorityTone(order.priority)}`}>
                        {labelOf(PRIORITY_LABELS, order.priority) || '—'}
                      </span>
                    </td>
                    <td><span className={`ws-tag ws-tag--${tone}`}>{labelOf(STATUS_LABELS, order.status)}</span></td>
                    <td>{order.teamName || order.supervisorName || '—'}</td>
                    <td className="ws-table-date">{fmtDate(order.scheduledFor || order.createdAt)}</td>
                  </tr>
                )
              })}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="ws-table-empty">
                    {all.length === 0 ? 'Sem ordens de trabalho registadas.' : 'Nenhuma ordem corresponde aos filtros.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pageCount > 1 && (
          <nav className="ws-pager" aria-label="Paginação">
            <button
              type="button"
              className="ws-pager-btn"
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={currentPage === 0}
            >
              <i className="fas fa-chevron-left" aria-hidden="true" /> Anterior
            </button>
            <span>
              Página {currentPage + 1} de {pageCount}
            </span>
            <button
              type="button"
              className="ws-pager-btn"
              onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))}
              disabled={currentPage >= pageCount - 1}
            >
              Seguinte <i className="fas fa-chevron-right" aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </WorkspaceShell>
  )
}

function priorityTone(priority?: string): string {
  const p = (priority || '').toLowerCase()
  if (p === 'urgent' || p === 'critical') return 'danger'
  if (p === 'high' || p === 'alta') return 'warn'
  if (p === 'low' || p === 'baixa') return 'ok'
  return 'info'
}
