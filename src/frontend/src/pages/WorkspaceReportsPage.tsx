import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import { fmtDateTime, fmtNumber } from '../utils/workspaceFormat'

/**
 * Relatórios (versão React).
 * Lista os relatórios gerados pela API; o download continua a passar pelo
 * endpoint do ficheiro (URL relativo devolvido em `url`).
 */

type Report = {
  id: string
  title?: string
  type?: string
  url?: string
  work_order_id?: string | null
  client_id?: string | null
  generated_at?: string | null
}

type Response = { reports?: Report[]; items?: Report[] }

const TYPE_LABELS: Record<string, string> = {
  auditoria: 'Auditoria',
  intervencao: 'Intervenção',
  mensal: 'Mensal',
  custo: 'Custo',
  preventivo: 'Preventivo',
  equipamento: 'Equipamento',
  cliente: 'Cliente',
}

const TYPE_TONE: Record<string, string> = {
  auditoria: 'warn',
  intervencao: 'info',
  mensal: 'ok',
  custo: 'danger',
}

export function WorkspaceReportsPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/reports')
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')

  const all = useMemo(() => {
    const raw = data?.reports ?? data?.items ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const types = useMemo(() => {
    const set = new Set(all.map(r => (r.type || '').toLowerCase()).filter(Boolean))
    return Array.from(set).sort()
  }, [all])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all
      .filter(r => {
        if (type !== 'all' && (r.type || '').toLowerCase() !== type) return false
        if (!q) return true
        return (r.title || '').toLowerCase().includes(q)
      })
      .sort((a, b) =>
        new Date(b.generated_at || 0).getTime() - new Date(a.generated_at || 0).getTime(),
      )
  }, [all, query, type])

  return (
    <WorkspaceShell
      title="Relatórios"
      description="Documentos gerados: auditorias, intervenções e relatórios de custo."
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
            placeholder="Pesquisar pelo título do relatório…"
            aria-label="Pesquisar relatórios"
          />
        </label>

        <label className="ws-select">
          <span>Tipo</span>
          <select value={type} onChange={e => setType(e.target.value)}>
            <option value="all">Todos ({fmtNumber(all.length)})</option>
            {types.map(key => (
              <option key={key} value={key}>
                {TYPE_LABELS[key] || key}
              </option>
            ))}
          </select>
        </label>

        <span className="ws-count">{loading ? 'A carregar…' : `${fmtNumber(filtered.length)} relatórios`}</span>
      </div>

      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar relatórios ({error}).
        </div>
      )}

      {!loading && filtered.length === 0 && !error && (
        <p className="ws-empty">Nenhum relatório corresponde aos filtros.</p>
      )}

      <div className="ws-card">
        <ul className="ws-list">
          {filtered.map(report => {
            const key = (report.type || '').toLowerCase()
            return (
              <li key={report.id}>
                <div className="ws-list-row ws-list-row--action">
                  <span className={`ws-list-dot ws-list-dot--${TYPE_TONE[key] || 'info'}`} aria-hidden="true" />
                  <div className="ws-list-main">
                    <strong>{report.title || 'Relatório sem título'}</strong>
                    <span>{fmtDateTime(report.generated_at)}</span>
                  </div>
                  <span className={`ws-tag ws-tag--${TYPE_TONE[key] || 'info'}`}>
                    {TYPE_LABELS[key] || report.type || 'Documento'}
                  </span>
                  {report.url ? (
                    <a className="ws-btn ws-btn-ghost ws-btn--sm" href={report.url} target="_blank" rel="noreferrer">
                      <i className="fas fa-download" aria-hidden="true" /> <span>PDF</span>
                    </a>
                  ) : (
                    <span className="ws-list-date">Sem ficheiro</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </WorkspaceShell>
  )
}
