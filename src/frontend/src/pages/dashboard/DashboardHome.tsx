import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'
import { formatCurrency } from '../../utils/dashboardFormat'
import {
  CriticalEquipmentRanking,
  ClientProfitability,
  ApprovalWorkflows,
  SmartNotifications,
  StockDashboard,
  PurchaseDashboard,
  ContractsDashboard,
  BillingDashboard,
  KnowledgePreview,
} from './DashboardSecondaryWidgets'

interface DashboardStats {
  workOrders: { open: number; inProgress: number; urgent: number; completed: number; total: number }
  equipment: { total: number; active: number }
  notifications: { unread: number }
}

// Minimal shape returned by GET /api/work-orders (see mapWorkOrder in src/server.ts).
// NOTE: this endpoint does not include `materials` or `timeLogs` (those live on the OT
// detail/time endpoints). The legacy dashboard falls back to fixed estimates (2.5h for a
// completed OT, 1.25h otherwise, no material cost) whenever those fields are absent — we
// replicate exactly that fallback here, so the compact KPIs below are the same
// approximation the legacy dashboard already shows for OTs without logged time/materials.
// A future pass can fetch real time-log/material totals per OT if more precision is needed.
export interface WorkOrderSummary {
  id: string
  status: string | null
  priority: string | null
  type: string | null
  origin: string | null
  createdAt: string | null
  equipmentId: string | null
  equipmentName: string | null
  title: string | null
}

export function getPriorityBadgeClass(p: string | null): string {
  return ({ Urgente: 'badge-red', Alta: 'badge-yellow', Média: 'badge-blue', Baixa: 'badge-green' } as Record<string, string>)[p || ''] || 'badge-gray'
}

export function getStatusBadgeClass(s: string | null): string {
  return (
    ({
      Aberta: 'badge-yellow',
      Agendada: 'badge-purple',
      'Em Curso': 'badge-blue',
      Pausada: 'badge-yellow',
      'Aguarda Material': 'badge-gray',
      'Aguarda Cliente': 'badge-gray',
      'Em andamento': 'badge-blue',
      'Em espera': 'badge-gray',
      Concluída: 'badge-green',
      Cancelada: 'badge-gray',
      Aberto: 'badge-yellow',
    } as Record<string, string>)[s || ''] || 'badge-gray'
  )
}

function getOTHours(o: WorkOrderSummary): number {
  return o.status === 'Concluída' ? 2.5 : 1.25
}

function getOTCost(o: WorkOrderSummary): number {
  const urgencyFactor = o.priority === 'Urgente' ? 1.8 : o.priority === 'Alta' ? 1.35 : 1
  return getOTHours(o) * 42 * urgencyFactor
}

function isFailureType(o: WorkOrderSummary): boolean {
  return (o.type ? ['Corretiva', 'Avaria', 'Emergência'].includes(o.type) : false) || o.origin === 'request'
}

interface ExecutiveKpis {
  mttr: string
  mtbf: string
  availability: string
  sla: string
  clientCosts: string
  equipmentCosts: string
  techHours: string
  bars: { label: string; value: number; max: number; hint: string }[]
}

function computeExecutiveKpis(ots: WorkOrderSummary[]): ExecutiveKpis {
  const total = ots.length || 1
  const failures = ots.filter(isFailureType)
  const totalHours = ots.reduce((sum, o) => sum + getOTHours(o), 0)
  const totalCost = ots.reduce((sum, o) => sum + getOTCost(o), 0)
  const slaOk = ots.filter((o) => o.priority !== 'Urgente' || o.status === 'Concluída' || o.status === 'Em Curso').length
  const mttr = failures.length ? totalHours / failures.length : 0
  const mtbf = failures.length ? Math.max(1, Math.round(30 / failures.length)) : 30
  const availability = Math.max(92, 100 - failures.length * 1.7)
  const sla = Math.round((slaOk / total) * 100)

  return {
    mttr: mttr.toFixed(1) + 'h',
    mtbf: mtbf + 'd',
    availability: availability.toFixed(1) + '%',
    sla: sla + '%',
    clientCosts: formatCurrency(totalCost),
    equipmentCosts: formatCurrency(totalCost * 0.82),
    techHours: totalHours.toFixed(1) + 'h',
    bars: [
      { label: '7 dias', value: Math.min(ots.length, 7), max: 7, hint: `${Math.min(ots.length, 7)} OTs` },
      { label: '30 dias', value: ots.length, max: Math.max(ots.length, 10), hint: `${ots.length} OTs` },
      { label: '12 meses', value: totalCost, max: Math.max(totalCost, 6000), hint: formatCurrency(totalCost) },
    ],
  }
}

function MiniBar({ label, value, max, hint }: { label: string; value: number; max: number; hint: string }) {
  const pct = max ? Math.max(8, Math.min(100, Math.round((value / max) * 100))) : 8
  return (
    <div className="dashboard-mini-bar">
      <div className="dashboard-mini-bar__header">
        <span>{label}</span>
        <span className="mono text-slate-300">{hint}</span>
      </div>
      <div className="dashboard-mini-bar__track">
        <div className="dashboard-mini-bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

const SPARK_OPEN = 'M2 30C15 30 17 12 30 12C43 12 46 34 58 34C72 34 74 18 87 18C100 18 101 28 114 28'
const SPARK_DONE = 'M2 32C13 32 18 22 29 22C40 22 45 12 56 12C67 12 74 27 85 27C96 27 102 18 114 18'
const SPARK_CRITICAL = 'M2 34C14 34 17 10 29 10C41 10 45 36 58 36C71 36 74 18 86 18C98 18 101 26 114 26'
const SPARK_EQUIP = 'M2 30C14 30 16 18 29 18C42 18 44 26 56 26C68 26 72 12 85 12C98 12 101 24 114 24'

function formatDatePt(date: Date): string {
  return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }).format(date)
}

export function DashboardHome({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [kpis, setKpis] = useState<ExecutiveKpis | null>(null)
  const [ots, setOts] = useState<WorkOrderSummary[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    apiClient<DashboardStats>('/api/stats', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setStats(data)
      })
      .catch(() => {
        if (!cancelled) setError('Não foi possível carregar as métricas.')
      })
    apiClient<{ workOrders: WorkOrderSummary[] }>('/api/work-orders', { headers: authHeaders() })
      .then((data) => {
        if (cancelled) return
        const list = data.workOrders || []
        setOts(list)
        setKpis(computeExecutiveKpis(list))
      })
      .catch(() => {
        /* KPIs compactos e widgets dependentes de OTs ficam vazios; o erro principal já é mostrado acima */
      })
    return () => {
      cancelled = true
    }
  }, [])

  const recentOts = ots.slice(-5).reverse()

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Admin'
  const roleLabel = user?.role ? user.role : ''

  return (
    <>
      <div className="dashboard-hero mb-6">
        <div className="dashboard-hero__eyebrow">
          <i className="fas fa-wave-square" /> Centro de comando operacional
        </div>
        <div className="dashboard-hero__title-row">
          <div>
            <h1 className="dashboard-hero__title mono">
              Bem-vindo de volta, <span id="dash-user-name">{firstName}</span>!
            </h1>
            <p className="dashboard-hero__subtitle" id="dash-user-email">
              {user?.email ? `${user.email} · ${roleLabel}` : 'Resumo da operação em tempo real.'}
            </p>
          </div>
          <div className="dashboard-hero__date">
            <i className="fas fa-calendar-days text-purple-300" />
            <span id="dashboard-date-pill">{formatDatePt(new Date())}</span>
          </div>
        </div>
      </div>

      {error && <div className="dashboard-empty mb-4">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="metric-card metric-card--hero">
          <div className="metric-card__header">
            <span className="metric-card__label">OTs Abertas</span>
            <span className="metric-card__icon metric-card__icon--purple">
              <i className="fas fa-clipboard-list" />
            </span>
          </div>
          <div className="metric-card__value mono" id="metric-ots-open">
            {stats ? stats.workOrders.open : '0'}
          </div>
          <div className="metric-card__sub">Intervenções em andamento, agendadas ou pendentes.</div>
          <div className="metric-card__status metric-card__status--info">Backlog operacional ativo</div>
          <div className="metric-card__spark" aria-hidden="true">
            <svg viewBox="0 0 116 46" fill="none">
              <path d={SPARK_OPEN} stroke="#8B5CF6" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="metric-card metric-card--hero">
          <div className="metric-card__header">
            <span className="metric-card__label">OTs Concluídas</span>
            <span className="metric-card__icon metric-card__icon--green">
              <i className="fas fa-circle-check" />
            </span>
          </div>
          <div className="metric-card__value mono" id="metric-ots-done">
            {stats ? stats.workOrders.completed : '0'}
          </div>
          <div className="metric-card__sub">Entrega acumulada com fecho e registo histórico.</div>
          <div className="metric-card__status metric-card__status--success">Execução com throughput positivo</div>
          <div className="metric-card__spark" aria-hidden="true">
            <svg viewBox="0 0 116 46" fill="none">
              <path d={SPARK_DONE} stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="metric-card metric-card--hero">
          <div className="metric-card__header">
            <span className="metric-card__label">Críticas</span>
            <span className="metric-card__icon metric-card__icon--amber">
              <i className="fas fa-triangle-exclamation" />
            </span>
          </div>
          <div className="metric-card__value mono" id="metric-critical">
            {stats ? stats.workOrders.urgent : '0'}
          </div>
          <div className="metric-card__sub">Itens de alta prioridade a exigir atenção imediata.</div>
          <div className="metric-card__status metric-card__status--alert">Acompanhamento reforçado</div>
          <div className="metric-card__spark" aria-hidden="true">
            <svg viewBox="0 0 116 46" fill="none">
              <path d={SPARK_CRITICAL} stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="metric-card metric-card--hero">
          <div className="metric-card__header">
            <span className="metric-card__label">Equipamentos</span>
            <span className="metric-card__icon metric-card__icon--blue">
              <i className="fas fa-microchip" />
            </span>
          </div>
          <div className="metric-card__value mono" id="metric-equip">
            {stats ? stats.equipment.total : '0'}
          </div>
          <div className="metric-card__sub">Ativos registados e monitorizados pela operação.</div>
          <div className="metric-card__status metric-card__status--info">Base instalada conectada</div>
          <div className="metric-card__spark" aria-hidden="true">
            <svg viewBox="0 0 116 46" fill="none">
              <path d={SPARK_EQUIP} stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6 dashboard-compact-grid">
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">MTTR</span>
            <span className="metric-card__icon metric-card__icon--blue" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-stopwatch" />
            </span>
          </div>
          <div id="kpi-mttr" className="metric-card__value metric-card__value--compact mono">
            {kpis?.mttr ?? '0h'}
          </div>
          <div className="metric-card__sub">Tempo médio de reparação</div>
        </div>
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">MTBF</span>
            <span className="metric-card__icon metric-card__icon--purple" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-gauge-high" />
            </span>
          </div>
          <div id="kpi-mtbf" className="metric-card__value metric-card__value--compact mono">
            {kpis?.mtbf ?? '0d'}
          </div>
          <div className="metric-card__sub">Tempo médio sem falha</div>
        </div>
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">Disponibilidade</span>
            <span className="metric-card__icon metric-card__icon--blue" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-circle-nodes" />
            </span>
          </div>
          <div id="kpi-availability" className="metric-card__value metric-card__value--compact mono">
            {kpis?.availability ?? '0%'}
          </div>
          <div className="metric-card__sub">SLA global da frota</div>
        </div>
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">SLA cumpridos</span>
            <span className="metric-card__icon metric-card__icon--green" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-shield-heart" />
            </span>
          </div>
          <div id="kpi-sla" className="metric-card__value metric-card__value--compact mono">
            {kpis?.sla ?? '0%'}
          </div>
          <div className="metric-card__sub">Cumprimento operacional</div>
        </div>
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">Custos clientes</span>
            <span className="metric-card__icon metric-card__icon--amber" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-euro-sign" />
            </span>
          </div>
          <div id="kpi-client-costs" className="metric-card__value metric-card__value--compact mono">
            {kpis?.clientCosts ?? '€0'}
          </div>
          <div className="metric-card__sub">Impacto mensal</div>
        </div>
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">Custos ativos</span>
            <span className="metric-card__icon metric-card__icon--green" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-wallet" />
            </span>
          </div>
          <div id="kpi-equipment-costs" className="metric-card__value metric-card__value--compact mono">
            {kpis?.equipmentCosts ?? '€0'}
          </div>
          <div className="metric-card__sub">Este mês</div>
        </div>
        <div className="metric-card metric-card--compact">
          <div className="metric-card__header">
            <span className="metric-card__label">Horas técnicos</span>
            <span className="metric-card__icon metric-card__icon--purple" style={{ width: 34, height: 34, borderRadius: 12 }}>
              <i className="fas fa-user-clock" />
            </span>
          </div>
          <div id="kpi-tech-hours" className="metric-card__value metric-card__value--compact mono">
            {kpis?.techHours ?? '0h'}
          </div>
          <div className="metric-card__sub">Carga operacional</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold mono">Histórico KPI</h3>
            <span className="badge badge-blue">7d · 30d · 12m</span>
          </div>
          <div id="kpi-history-chart" className="space-y-3">
            {(kpis?.bars ?? []).map((bar) => (
              <MiniBar key={bar.label} {...bar} />
            ))}
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold mono">Equipamentos Críticos</h3>
            <i className="fas fa-triangle-exclamation text-yellow-400" />
          </div>
          <div id="critical-equipment-ranking" className="space-y-2">
            <CriticalEquipmentRanking ots={ots} />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold mono">Rentabilidade</h3>
            <i className="fas fa-chart-line text-green-400" />
          </div>
          <div id="client-profitability" className="space-y-2">
            <ClientProfitability otsCount={ots.length} />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="font-semibold mono mb-4">Workflow de Aprovação</h3>
          <div id="approval-workflows" className="space-y-3">
            <ApprovalWorkflows />
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold mono mb-4">Notificações Inteligentes</h3>
          <div id="smart-notifications" className="space-y-2">
            <SmartNotifications />
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold mono mb-4">Stock Premium</h3>
          <div id="stock-dashboard" className="space-y-2">
            <StockDashboard />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold mono">Compras e Fornecedores</h3>
            <button className="btn-ghost text-xs" disabled title="Disponível quando o módulo de Compras for migrado">
              <i className="fas fa-plus" /> Pedido
            </button>
          </div>
          <div id="purchase-dashboard" className="space-y-2">
            <PurchaseDashboard />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold mono">Contratos de Manutenção</h3>
            <span className="badge badge-green">SLA</span>
          </div>
          <div id="contracts-dashboard" className="space-y-2">
            <ContractsDashboard />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold mono">Faturação</h3>
            <button className="btn-ghost text-xs" disabled title="Disponível quando o módulo de Faturação for migrado">
              <i className="fas fa-file-invoice" /> Gerar
            </button>
          </div>
          <div id="billing-dashboard" className="space-y-2">
            <BillingDashboard />
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <i className="fas fa-bolt text-purple-400" />
            <h3 className="font-semibold mono">Atividade recente</h3>
          </div>
          <div id="dash-activity">
            {ots.length === 0 ? (
              <div className="dashboard-empty">Nenhuma atividade recente.</div>
            ) : (
              recentOts.map((o, idx) => {
                const tones = ['', ' dashboard-activity-row__icon--blue', ' dashboard-activity-row__icon--green', ' dashboard-activity-row__icon--amber']
                return (
                  <a
                    key={o.id}
                    className="dashboard-activity-row"
                    href={`/app/?page=ots`}
                    title="Abre a lista de OTs no dashboard legado — o detalhe da OT ainda não foi migrado"
                  >
                    <span className="dashboard-activity-row__left">
                      <span className={`dashboard-activity-row__icon${tones[idx % tones.length]}`}>
                        <i className="fas fa-wrench" />
                      </span>
                      <span className="dashboard-activity-row__body">
                        <span className="dashboard-activity-row__title">{o.title || 'OT sem título'}</span>
                        <span className="dashboard-activity-row__meta">
                          {o.status || 'Sem estado'} · {o.type || 'Operacional'}
                        </span>
                      </span>
                    </span>
                    <span className="dashboard-activity-row__value mono">{Math.max(1, Math.round(getOTHours(o)))}h</span>
                  </a>
                )
              })
            )}
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <i className="fas fa-book text-blue-400" />
            <h3 className="font-semibold mono">Base de conhecimento</h3>
          </div>
          <div id="dash-knowledge">
            <KnowledgePreview />
          </div>
        </div>
      </div>

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">OTs Recentes</h3>
          <button className="btn-ghost text-sm" disabled title="Disponível quando o módulo de OTs for migrado">
            Ver todas <i className="fas fa-arrow-right" />
          </button>
        </div>
        <div id="dash-ots-list">
          {ots.length === 0 ? (
            <div className="dashboard-empty">Nenhuma OT criada ainda.</div>
          ) : (
            recentOts.map((o) => (
              <a
                key={o.id}
                className="dashboard-ot-row"
                href="/app/?page=ots"
                title="Abre a lista de OTs no dashboard legado — o detalhe da OT ainda não foi migrado"
              >
                <span className="dashboard-ot-row__left">
                  <span className="dashboard-ot-row__body">
                    <span className="dashboard-ot-row__title">{o.title || 'OT sem título'}</span>
                    <span className="dashboard-ot-row__meta mono">
                      {o.id || '—'} · {o.equipmentName || 'Sem equipamento'}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className={`badge ${getPriorityBadgeClass(o.priority)}`}>{o.priority || 'Normal'}</span>
                  <span className={`badge ${getStatusBadgeClass(o.status)}`}>{o.status || 'Aberta'}</span>
                </span>
              </a>
            ))
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Ações rápidas</h3>
          <span className="badge badge-purple text-xs">
            <i className="fas fa-bolt" /> Atalhos
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <a className="card p-4 text-center quick-action" href="/app/?page=ots" title="Abre a criação de OT no dashboard legado (modal ainda não migrado)">
            <i className="fas fa-plus-circle text-purple-400 text-xl mb-2 block" />
            <div className="text-sm font-semibold">Nova OT</div>
            <div className="text-xs text-slate-500 mt-1">Criar ordem</div>
          </a>
          <a className="card p-4 text-center quick-action" href="/app/?page=equipment" title="Abre o registo de equipamento no dashboard legado (modal ainda não migrado)">
            <i className="fas fa-microchip text-blue-400 text-xl mb-2 block" />
            <div className="text-sm font-semibold">Novo Equipamento</div>
            <div className="text-xs text-slate-500 mt-1">Registar ativo</div>
          </a>
          <button className="card p-4 text-center quick-action" onClick={() => onNavigate('ai-assistant')}>
            <i className="fas fa-robot text-green-400 text-xl mb-2 block" />
            <div className="text-sm font-semibold">Assistente IA</div>
            <div className="text-xs text-slate-500 mt-1">Diagnóstico</div>
          </button>
          <a className="card p-4 text-center quick-action" href="/app/?page=knowledge" title="Abre a base de conhecimento no dashboard legado (modal ainda não migrado)">
            <i className="fas fa-book-open text-yellow-400 text-xl mb-2 block" />
            <div className="text-sm font-semibold">Novo Artigo</div>
            <div className="text-xs text-slate-500 mt-1">Base de conhecimento</div>
          </a>
        </div>
      </div>
    </>
  )
}
