import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import { fmtNumber } from '../utils/workspaceFormat'

/**
 * Equipamentos (versão React).
 * Cartões agrupados por criticidade, com pesquisa e filtro de estado.
 * A API devolve snake_case (`criticality`, `client_name`, `location`).
 */

type Equipment = {
  id: string
  code?: string
  name?: string
  brand?: string | null
  model?: string | null
  serial?: string | null
  location?: string | null
  criticality?: string
  status?: string
  client_name?: string | null
}

type Response = { items?: Equipment[]; equipment?: Equipment[] }

const CRITICALITY_LABELS: Record<string, string> = {
  critical: 'Crítica',
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
}

const CRITICALITY_TONE: Record<string, string> = {
  critical: 'danger',
  high: 'warn',
  medium: 'info',
  low: 'ok',
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Ativo',
  inactive: 'Inativo',
  maintenance: 'Em manutenção',
  retired: 'Abatido',
  stopped: 'Parado',
}

export function WorkspaceEquipmentPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/equipment')
  const [query, setQuery] = useState('')
  const [criticality, setCriticality] = useState('all')

  const all = useMemo(() => {
    const raw = data?.items ?? data?.equipment ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const counts = useMemo(() => {
    const acc: Record<string, number> = {}
    all.forEach(e => {
      const key = (e.criticality || 'low').toLowerCase()
      acc[key] = (acc[key] || 0) + 1
    })
    return acc
  }, [all])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all.filter(e => {
      if (criticality !== 'all' && (e.criticality || '').toLowerCase() !== criticality) return false
      if (!q) return true
      return [e.name, e.code, e.brand, e.model, e.location, e.client_name, e.serial]
        .some(v => (v || '').toLowerCase().includes(q))
    })
  }, [all, query, criticality])

  return (
    <WorkspaceShell
      title="Equipamentos"
      description="Ativos, criticidade e localização de toda a frota."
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
            placeholder="Pesquisar por nome, código, marca, cliente ou localização…"
            aria-label="Pesquisar equipamentos"
          />
        </label>

        <label className="ws-select">
          <span>Criticidade</span>
          <select value={criticality} onChange={e => setCriticality(e.target.value)}>
            <option value="all">Todas ({fmtNumber(all.length)})</option>
            {Object.keys(CRITICALITY_LABELS).map(key => (
              <option key={key} value={key}>
                {CRITICALITY_LABELS[key]} ({fmtNumber(counts[key] || 0)})
              </option>
            ))}
          </select>
        </label>

        <span className="ws-count">{loading ? 'A carregar…' : `${fmtNumber(filtered.length)} equipamentos`}</span>
      </div>

      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar equipamentos ({error}).
        </div>
      )}

      {!loading && filtered.length === 0 && !error && (
        <p className="ws-empty">Nenhum equipamento corresponde aos filtros.</p>
      )}

      <div className="ws-cards-grid">
        {filtered.slice(0, 120).map(item => {
          const crit = (item.criticality || 'low').toLowerCase()
          const tone = CRITICALITY_TONE[crit] || 'neutral'
          return (
            <article key={item.id} className="ws-item-card">
              <header>
                <span className={`ws-tag ws-tag--${tone}`}>{CRITICALITY_LABELS[crit] || crit}</span>
                <span className="ws-item-code">{item.code || '—'}</span>
              </header>
              <h3>{item.name || 'Sem nome'}</h3>
              <p className="ws-item-sub">
                {[item.brand, item.model].filter(Boolean).join(' · ') || 'Marca/modelo não registados'}
              </p>
              <dl className="ws-item-meta">
                <div>
                  <dt><i className="fas fa-location-dot" aria-hidden="true" /> Localização</dt>
                  <dd>{item.location || '—'}</dd>
                </div>
                <div>
                  <dt><i className="fas fa-briefcase" aria-hidden="true" /> Cliente</dt>
                  <dd>{item.client_name || '—'}</dd>
                </div>
                <div>
                  <dt><i className="fas fa-circle-info" aria-hidden="true" /> Estado</dt>
                  <dd>{STATUS_LABELS[(item.status || '').toLowerCase()] || item.status || '—'}</dd>
                </div>
              </dl>
            </article>
          )
        })}
      </div>

      {filtered.length > 120 && (
        <p className="ws-empty">
          A mostrar os primeiros 120 de {fmtNumber(filtered.length)} equipamentos. Usa a pesquisa para refinar.
        </p>
      )}
    </WorkspaceShell>
  )
}
