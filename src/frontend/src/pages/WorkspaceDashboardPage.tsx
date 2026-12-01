import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'

/* ── Tipos das respostas reais da API ───────────────────────────────────── */

type Stats = {
  workOrders: { open: number; inProgress: number; urgent: number; completed: number; total: number }
  equipment: { total: number; active: number; critical?: number }
  notifications: { unread: number }
  period?: { days: number; completed: number; total: number; completionRate: number; mttrHours: number | null }
}

type WorkOrder = {
  id: string
  title?: string
  status?: string
  priority?: string
  type?: string
  /** A API devolve camelCase (scheduledFor/createdAt/equipmentName/teamName) */
  scheduledFor?: string | null
  createdAt?: string | null
  equipmentName?: string | null
  clientName?: string | null
  teamName?: string | null
  supervisorName?: string | null
  /** Compatibilidade com as variantes snake_case que o legado também usa */
  scheduled_date?: string | null
  created_at?: string | null
  equipment?: { name?: string } | null
  technician?: { name?: string } | null
}

/* Traduções PT-PT dos códigos vindos da base de dados (antes aparecia
   "in_progress", "preventive", "completed" em bruto na interface). */
const STATUS_LABELS: Record<string, string> = {
  open: 'Aberta',
  scheduled: 'Agendada',
  assigned: 'Atribuída',
  in_progress: 'Em curso',
  paused: 'Em pausa',
  pending: 'Pendente',
  completed: 'Concluída',
  cancelled: 'Cancelada',
  closed: 'Fechada',
  draft: 'Rascunho',
}

const TYPE_LABELS: Record<string, string> = {
  preventive: 'Preventiva',
  corrective: 'Corretiva',
  corrective_maintenance: 'Corretiva',
  breakdown: 'Avaria',
  emergency: 'Emergência',
  inspection: 'Inspeção',
  round: 'Ronda',
  checklist: 'Checklist',
  request: 'Pedido',
  installation: 'Instalação',
}

function labelStatus(status?: string): string {
  if (!status) return 'Sem estado'
  return STATUS_LABELS[status.toLowerCase()] || status
}

function labelType(type?: string): string {
  if (!type) return ''
  return TYPE_LABELS[type.toLowerCase()] || type
}

type WorkOrdersResponse = { items?: WorkOrder[]; workOrders?: WorkOrder[] }

/* ── Helpers ────────────────────────────────────────────────────────────── */

const numberFmt = new Intl.NumberFormat('pt-PT')

function fmtNumber(value: number | null | undefined): string {
  return numberFmt.format(Math.round(Number(value) || 0))
}

function fmtHours(value: number | null | undefined): string {
  const n = Number(value) || 0
  return `${n.toFixed(1).replace('.', ',')} h`
}

function fmtDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' })
}

function statusTone(status?: string): string {
  const s = (status || '').toLowerCase()
  if (s.includes('conclu') || s.includes('fechad') || s.includes('done')) return 'ok'
  if (s.includes('curso') || s.includes('andamento') || s.includes('progress')) return 'info'
  if (s.includes('atras') || s.includes('urgent') || s.includes('críti') || s.includes('criti')) return 'danger'
  if (s.includes('abert') || s.includes('pendente') || s.includes('agendad')) return 'warn'
  return 'neutral'
}

const STATUS_FILTERS = [
  { key: 'all', label: 'Todas' },
  { key: 'open', label: 'Abertas' },
  { key: 'progress', label: 'Em curso' },
  { key: 'done', label: 'Concluídas' },
] as const

/* ── Página ─────────────────────────────────────────────────────────────── */

export function WorkspaceDashboardPage() {
  const stats = useApi<Stats>('/api/stats')
  const orders = useApi<WorkOrdersResponse>('/api/work-orders')
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]['key']>('all')

  const list = useMemo(() => {
    const raw = orders.data?.items ?? orders.data?.workOrders ?? []
    return Array.isArray(raw) ? raw : []
  }, [orders.data])

  const filtered = useMemo(() => {
    if (filter === 'all') return list
    return list.filter(o => {
      const s = (o.status || '').toLowerCase()
      if (filter === 'done') return s.includes('conclu') || s.includes('fechad')
      if (filter === 'progress') return s.includes('curso') || s.includes('andamento')
      return !s.includes('conclu') && !s.includes('fechad')
    })
  }, [list, filter])

  const recent = useMemo(
    () => [...filtered]
      .sort((a, b) => {
        const da = new Date(a.scheduledFor || a.createdAt || 0).getTime()
        const db = new Date(b.scheduledFor || b.createdAt || 0).getTime()
        return db - da
      })
      .slice(0, 8),
    [filtered],
  )

  const s = stats.data
  const completion = s?.period?.completionRate ?? (s && s.workOrders.total
    ? Math.round((s.workOrders.completed / s.workOrders.total) * 1000) / 10
    : 0)

  return (
    <WorkspaceShell
      title="Visão geral"
      description="Indicadores operacionais em tempo real, direto da base de dados."
      actions={
        <>
          <button type="button" className="ws-btn ws-btn-ghost" onClick={() => { stats.reload(); orders.reload() }}>
            <i className="fas fa-rotate-right" aria-hidden="true" /> <span>Atualizar</span>
          </button>
          <Link to="/workspace/ots" className="ws-btn ws-btn-primary">
            <i className="fas fa-wrench" aria-hidden="true" /> <span>Ver OTs</span>
          </Link>
        </>
      }
    >
      {stats.error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" />
          <span>Não foi possível carregar os indicadores ({stats.error}). Tenta novamente.</span>
        </div>
      )}

      <nav className="ws-quick" aria-label="Atalhos">
        {[
          { to: '/workspace/ots', label: 'Ordens de Trabalho', icon: 'fa-wrench' },
          { to: '/workspace/kanban', label: 'Kanban', icon: 'fa-table-columns' },
          { to: '/workspace/equipment', label: 'Equipamentos', icon: 'fa-microchip' },
          { to: '/workspace/calendar', label: 'Calendário', icon: 'fa-calendar-days' },
          { to: '/workspace/materials', label: 'Material', icon: 'fa-boxes-stacked' },
          { to: '/workspace/relatorios', label: 'Relatórios', icon: 'fa-chart-line' },
        ].map(item => (
          <Link key={item.to} to={item.to} className="ws-quick-item">
            <i className={`fas ${item.icon}`} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <section className="ws-kpis" aria-label="Indicadores principais">
        <KpiCard
          label="OTs abertas"
          value={fmtNumber(s?.workOrders.open)}
          hint={s ? `${fmtNumber(s.workOrders.inProgress)} em curso · ${fmtNumber(s.workOrders.urgent)} urgentes` : ' '}
          icon="fa-clipboard-list"
          tone="purple"
          loading={stats.loading}
        />
        <KpiCard
          label="Concluídas"
          value={fmtNumber(s?.workOrders.completed)}
          hint={s ? `de ${fmtNumber(s.workOrders.total)} OTs no total` : ' '}
          icon="fa-circle-check"
          tone="green"
          loading={stats.loading}
        />
        <KpiCard
          label="Equipamentos"
          value={fmtNumber(s?.equipment.total)}
          hint={s ? `${fmtNumber(s.equipment.active)} ativos · ${fmtNumber(s.equipment.critical)} críticos` : ' '}
          icon="fa-microchip"
          tone="blue"
          loading={stats.loading}
        />
        <KpiCard
          label="Taxa de conclusão"
          value={`${String(completion).replace('.', ',')}%`}
          hint={s?.period ? `últimos ${s.period.days} dias` : ' '}
          icon="fa-chart-simple"
          tone="amber"
          loading={stats.loading}
        />
      </section>

      <section className="ws-row">
        <div className="ws-card ws-card--grow">
          <header className="ws-card-head">
            <div>
              <h2>Ordens de trabalho recentes</h2>
              <p>{orders.loading ? 'A carregar…' : `${filtered.length} de ${list.length} ordens`}</p>
            </div>
            <div className="ws-chips" role="tablist" aria-label="Filtrar ordens">
              {STATUS_FILTERS.map(f => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  className={`ws-chip${filter === f.key ? ' is-active' : ''}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </header>

          {orders.error ? (
            <p className="ws-empty">Não foi possível carregar as ordens ({orders.error}).</p>
          ) : recent.length === 0 ? (
            <p className="ws-empty">{orders.loading ? 'A carregar ordens…' : 'Sem ordens para este filtro.'}</p>
          ) : (
            <ul className="ws-list">
              {recent.map(order => (
                <li key={order.id} className="ws-list-row">
                  <span className={`ws-dot ws-dot--${statusTone(order.status)}`} aria-hidden="true" />
                  <div className="ws-list-main">
                    <strong>{order.title || 'Sem título'}</strong>
                    <span>
                      {order.equipmentName || labelType(order.type) || 'Sem equipamento'}
                      {(() => {
                        const who = order.teamName || order.supervisorName || order.technician?.name
                        return who ? ` · ${who}` : ''
                      })()}
                    </span>
                  </div>
                  <span className={`ws-tag ws-tag--${statusTone(order.status)}`}>{labelStatus(order.status)}</span>
                  <span className="ws-list-date">{fmtDate(order.scheduledFor || order.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="ws-card ws-card--side">
          <header className="ws-card-head">
            <div>
              <h2>Saúde da operação</h2>
              <p>Indicadores de manutenção</p>
            </div>
          </header>

          <dl className="ws-metrics">
            <div>
              <dt>MTTR médio</dt>
              <dd>{stats.loading ? '—' : fmtHours(s?.period?.mttrHours)}</dd>
            </div>
            <div>
              <dt>Notificações por ler</dt>
              <dd>{stats.loading ? '—' : fmtNumber(s?.notifications.unread)}</dd>
            </div>
            <div>
              <dt>Equipamentos críticos</dt>
              <dd>{stats.loading ? '—' : fmtNumber(s?.equipment.critical)}</dd>
            </div>
          </dl>

          <div className="ws-progress" aria-hidden="true">
            <div className="ws-progress-bar" style={{ width: `${Math.min(100, Math.max(0, Number(completion) || 0))}%` }} />
          </div>
          <p className="ws-progress-caption">
            {String(completion).replace('.', ',')}% das ordens fechadas
            {s?.period ? ` nos últimos ${s.period.days} dias` : ''}.
          </p>

          <Link to="/ia" className="ws-side-cta">
            <i className="fas fa-wand-magic-sparkles" aria-hidden="true" />
            <span>
              <strong>Perguntar ao agente</strong>
              <small>Diagnóstico e planos preventivos com o contexto da tua operação.</small>
            </span>
          </Link>
        </aside>
      </section>
    </WorkspaceShell>
  )
}

function KpiCard({
  label, value, hint, icon, tone, loading,
}: {
  label: string
  value: string
  hint: string
  icon: string
  tone: 'purple' | 'green' | 'blue' | 'amber'
  loading: boolean
}) {
  return (
    <article className={`ws-kpi ws-kpi--${tone}`}>
      <div className="ws-kpi-head">
        <span className="ws-kpi-label">{label}</span>
        <span className="ws-kpi-icon"><i className={`fas ${icon}`} aria-hidden="true" /></span>
      </div>
      <div className={`ws-kpi-value${loading ? ' is-loading' : ''}`}>{loading ? '—' : value}</div>
      <p className="ws-kpi-hint">{hint}</p>
    </article>
  )
}
