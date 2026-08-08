import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'

interface DashboardStats {
  workOrders: { open: number; inProgress: number; urgent: number; completed: number; total: number }
  equipment: { total: number; active: number }
  notifications: { unread: number }
}

const SPARK_OPEN = 'M2 30C15 30 17 12 30 12C43 12 46 34 58 34C72 34 74 18 87 18C100 18 101 28 114 28'
const SPARK_DONE = 'M2 32C13 32 18 22 29 22C40 22 45 12 56 12C67 12 74 27 85 27C96 27 102 18 114 18'
const SPARK_CRITICAL = 'M2 34C14 34 17 10 29 10C41 10 45 36 58 36C71 36 74 18 86 18C98 18 101 26 114 26'
const SPARK_EQUIP = 'M2 30C14 30 16 18 29 18C42 18 44 26 56 26C68 26 72 12 85 12C98 12 101 24 114 24'

function formatDatePt(date: Date): string {
  return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }).format(date)
}

export function DashboardHome() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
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
    return () => {
      cancelled = true
    }
  }, [])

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

      <div className="card p-5">
        <p className="text-sm opacity-50">
          Os KPIs compactos (MTTR, MTBF, disponibilidade, custos…) e os widgets secundários (equipamentos
          críticos, rentabilidade, compras, faturação, etc.) seguem no próximo módulo (3b/3c), conforme o
          <code> MIGRATION_PLAN.md</code>.
        </p>
      </div>
    </>
  )
}
