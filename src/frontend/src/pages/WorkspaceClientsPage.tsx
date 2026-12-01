import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import { fmtDate, fmtNumber } from '../utils/workspaceFormat'

/**
 * Clientes (versão React).
 * A API devolve `{ clients: [...] }` em snake_case (tax_id, created_at, since).
 */

type Client = {
  id: string
  name?: string
  email?: string | null
  phone?: string | null
  tax_id?: string | null
  sector?: string | null
  status?: string | null
  active?: boolean
  since?: string | null
  decommissioned_at?: string | null
}

type Response = { clients?: Client[]; items?: Client[] }

const STATUS_LABELS: Record<string, string> = {
  ativo: 'Ativo',
  inactive: 'Inativo',
  desativado: 'Desativado',
  suspenso: 'Suspenso',
}

export function WorkspaceClientsPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/clients')
  const [query, setQuery] = useState('')
  const [segment, setSegment] = useState('all')

  const all = useMemo(() => {
    const raw = data?.clients ?? data?.items ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const segments = useMemo(() => {
    const set = new Set(all.map(c => c.sector).filter(Boolean) as string[])
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt'))
  }, [all])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all.filter(c => {
      if (segment !== 'all' && c.sector !== segment) return false
      if (!q) return true
      return [c.name, c.email, c.phone, c.tax_id, c.sector].some(v => (v || '').toLowerCase().includes(q))
    })
  }, [all, query, segment])

  const activeCount = all.filter(c => c.active !== false && (c.status || 'ativo') !== 'desativado').length

  return (
    <WorkspaceShell
      title="Clientes"
      description="Carteira de clientes, contactos e setor de atividade."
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
            placeholder="Pesquisar por nome, email, telefone, NIF ou setor…"
            aria-label="Pesquisar clientes"
          />
        </label>

        <label className="ws-select">
          <span>Setor</span>
          <select value={segment} onChange={e => setSegment(e.target.value)}>
            <option value="all">Todos ({fmtNumber(all.length)})</option>
            {segments.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        <span className="ws-count">
          {loading ? 'A carregar…' : `${fmtNumber(filtered.length)} clientes · ${fmtNumber(activeCount)} ativos`}
        </span>
      </div>

      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar clientes ({error}).
        </div>
      )}

      {!loading && filtered.length === 0 && !error && (
        <p className="ws-empty">Nenhum cliente corresponde aos filtros.</p>
      )}

      <div className="ws-cards-grid">
        {filtered.map(client => {
          const isActive = client.active !== false && (client.status || 'ativo') !== 'desativado'
          return (
            <article key={client.id} className="ws-item-card">
              <header>
                <span className={`ws-tag ws-tag--${isActive ? 'ok' : 'neutral'}`}>
                  {STATUS_LABELS[(client.status || 'ativo').toLowerCase()] || (isActive ? 'Ativo' : 'Inativo')}
                </span>
                {client.sector && <span className="ws-item-code">{client.sector}</span>}
              </header>
              <h3>{client.name || 'Sem nome'}</h3>
              <p className="ws-item-sub">{client.tax_id || 'NIF não registado'}</p>
              <dl className="ws-item-meta">
                <div>
                  <dt><i className="fas fa-envelope" aria-hidden="true" /> Email</dt>
                  <dd>{client.email || '—'}</dd>
                </div>
                <div>
                  <dt><i className="fas fa-phone" aria-hidden="true" /> Telefone</dt>
                  <dd>{client.phone || '—'}</dd>
                </div>
                <div>
                  <dt><i className="fas fa-calendar-check" aria-hidden="true" /> Cliente desde</dt>
                  <dd>{fmtDate(client.since || undefined)}</dd>
                </div>
              </dl>
            </article>
          )
        })}
      </div>
    </WorkspaceShell>
  )
}
