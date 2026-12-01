import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import { fmtNumber } from '../utils/workspaceFormat'

/**
 * Material / armazém (versão React).
 * Lê /api/parts e destaca o que está abaixo do stock mínimo — no legado essa
 * informação existia mas não havia filtro dedicado.
 */

type Part = {
  id: string
  name?: string
  sku?: string | null
  category?: string | null
  unit?: string | null
  unit_cost?: string | number | null
  stock?: number | null
  min_stock?: number | null
  location?: string | null
  status?: string | null
}

type Response = { parts?: Part[]; items?: Part[] }

/* Um artigo só está "abaixo do mínimo" quando existe mínimo definido:
   no seed muitos artigos têm stock 0 e min_stock 0 (sem mínimo), e a
   comparação 0 <= 0 marcava os 80 artigos como "Repor". */
function isLowStock(part: Part): boolean {
  const min = Number(part.min_stock || 0)
  const stock = Number(part.stock || 0)
  return min > 0 && stock < min
}

function money(value: string | number | null | undefined): string {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return `${n.toFixed(2).replace('.', ',')} €`
}

export function WorkspaceMaterialsPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/parts')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [onlyLow, setOnlyLow] = useState(false)

  const all = useMemo(() => {
    const raw = data?.parts ?? data?.items ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const categories = useMemo(
    () => Array.from(new Set(all.map(p => p.category).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b, 'pt')),
    [all],
  )

  const lowStock = useMemo(() => all.filter(isLowStock).length, [all])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all.filter(p => {
      if (onlyLow && !isLowStock(p)) return false
      if (category !== 'all' && p.category !== category) return false
      if (!q) return true
      return [p.name, p.sku, p.category, p.location].some(v => (v || '').toLowerCase().includes(q))
    })
  }, [all, category, onlyLow, query])

  return (
    <WorkspaceShell
      title="Material"
      description="Peças em armazém, stock mínimo e custo unitário."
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
            placeholder="Pesquisar por nome, SKU, categoria ou localização…"
            aria-label="Pesquisar material"
          />
        </label>

        <label className="ws-select">
          <span>Categoria</span>
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="all">Todas ({fmtNumber(all.length)})</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={`ws-toggle${onlyLow ? ' is-on' : ''}`}
          aria-pressed={onlyLow}
          onClick={() => setOnlyLow(v => !v)}
        >
          <i className="fas fa-triangle-exclamation" aria-hidden="true" />
          Abaixo do mínimo ({fmtNumber(lowStock)})
        </button>

        <span className="ws-count">{loading ? 'A carregar…' : `${fmtNumber(filtered.length)} artigos`}</span>
      </div>

      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar material ({error}).
        </div>
      )}

      {!loading && filtered.length === 0 && !error && (
        <p className="ws-empty">Nenhum artigo corresponde aos filtros.</p>
      )}

      <div className="ws-cards-grid">
        {filtered.slice(0, 150).map(part => {
          const stock = Number(part.stock || 0)
          const min = Number(part.min_stock || 0)
          const low = isLowStock(part)
          return (
            <article key={part.id} className={`ws-item-card${low ? ' ws-item-card--alert' : ''}`}>
              <header>
                <span className={`ws-tag ws-tag--${low ? 'danger' : 'ok'}`}>
                  {low ? 'Repor' : 'Em stock'}
                </span>
                <span className="ws-item-code">{part.sku || '—'}</span>
              </header>
              <h3>{part.name || 'Sem nome'}</h3>
              <p className="ws-item-sub">
                {part.category || 'Sem categoria'} · {money(part.unit_cost)}
              </p>
              <dl className="ws-item-meta">
                <div>
                  <dt><i className="fas fa-cubes" aria-hidden="true" /> Stock</dt>
                  <dd>
                    {fmtNumber(stock)} {part.unit || 'un'}
                    {min > 0 ? ` (mín. ${fmtNumber(min)})` : ''}
                  </dd>
                </div>
                <div>
                  <dt><i className="fas fa-location-dot" aria-hidden="true" /> Localização</dt>
                  <dd>{part.location || '—'}</dd>
                </div>
              </dl>
            </article>
          )
        })}
      </div>

      {filtered.length > 150 && (
        <p className="ws-empty">
          A mostrar os primeiros 150 de {fmtNumber(filtered.length)} artigos. Usa a pesquisa para refinar.
        </p>
      )}
    </WorkspaceShell>
  )
}
