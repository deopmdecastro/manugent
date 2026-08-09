import { useEffect, useState } from 'react'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'
import { formatCurrency } from '../../utils/dashboardFormat'
import type { WorkOrderSummary } from './DashboardHome'

// ── Tipos mínimos das respostas do backend usadas por estes widgets ──

interface EquipmentSummary {
  id: string
  code: string | null
  name: string | null
  criticality: string | null
}

interface ClientSummary {
  id: string
  name: string | null
}

interface NotificationSummary {
  id: string
  title: string | null
  type: string | null
  read_at: string | null
}

interface SupplierRaw {
  id: string
  active: boolean | null
}

interface PurchaseOrderRaw {
  id: string
  item_description: string | null
  cost_center: string | null
  status: string | null
  total_amount: number | null
  supplier: { name: string } | null
}

interface ContractRaw {
  id: string
  client_name: string | null
  sla_hours: number | null
  end_date: string | null
}

interface QuoteRaw {
  id: string
  reference: string | null
  description: string | null
  amount: number | null
  created_at: string | null
}

// ── Helpers portados 1:1 do legado ──

function isFailureType(o: WorkOrderSummary): boolean {
  return (o.type ? ['Corretiva', 'Avaria', 'Emergência'].includes(o.type) : false) || o.origin === 'request'
}

function getOTHours(o: WorkOrderSummary): number {
  return o.status === 'Concluída' ? 2.5 : 1.25
}

function getOTCost(o: WorkOrderSummary): number {
  const urgencyFactor = o.priority === 'Urgente' ? 1.8 : o.priority === 'Alta' ? 1.35 : 1
  return getOTHours(o) * 42 * urgencyFactor
}

const PURCHASE_STATUS_MAP: Record<string, string> = {
  rascunho: 'Rascunho',
  pendente_aprovacao: 'Aprovação',
  aprovada: 'Aprovada',
  encomendada: 'Encomendada',
  recebida: 'Recebida',
  cancelada: 'Cancelada',
}

function isPurchaseReceived(status: string): boolean {
  return status === 'Recebida' || status === 'Recebido'
}

// ── Equipamentos Críticos ──

export function CriticalEquipmentRanking({ ots }: { ots: WorkOrderSummary[] }) {
  const [equipment, setEquipment] = useState<EquipmentSummary[] | null>(null)

  useEffect(() => {
    let cancelled = false
    apiClient<{ equipment: EquipmentSummary[] }>('/api/equipment', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setEquipment(data.equipment || [])
      })
      .catch(() => {
        if (!cancelled) setEquipment([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (equipment === null) return <div className="dashboard-empty">A carregar…</div>

  const rows = equipment
    .map((eq) => {
      const related = ots.filter((o) => o.equipmentId === eq.id || o.equipmentName === eq.name)
      const failures =
        related.filter((o) => isFailureType(o) || (o.priority ? ['Alta', 'Urgente'].includes(o.priority) : false))
          .length || (eq.criticality === 'Crítico' ? 3 : 1)
      const cost = related.reduce((sum, o) => sum + getOTCost(o), 0) || (eq.criticality === 'Crítico' ? 4500 : 1200)
      return { name: eq.code || eq.name || 'Equipamento', failures, cost }
    })
    .sort((a, b) => b.failures - a.failures)
    .slice(0, 5)

  if (!rows.length) return <div className="dashboard-empty">Sem equipamentos críticos.</div>

  return (
    <>
      {rows.map((r, idx) => {
        const badge = r.failures >= 4 ? 'badge-red' : r.failures >= 2 ? 'badge-yellow' : 'badge-blue'
        return (
          <div className="dashboard-ranked-row" key={idx}>
            <div>
              <div className="dashboard-ranked-row__title">{r.name}</div>
              <div className="dashboard-ranked-row__meta">
                <span className={`badge ${badge}`}>{r.failures} falhas</span>
              </div>
            </div>
            <div className="dashboard-ranked-row__value mono">{formatCurrency(r.cost)}</div>
          </div>
        )
      })}
    </>
  )
}

// ── Rentabilidade por Cliente ──

export function ClientProfitability({ otsCount }: { otsCount: number }) {
  const [clients, setClients] = useState<ClientSummary[] | null>(null)

  useEffect(() => {
    let cancelled = false
    apiClient<{ clients: ClientSummary[] }>('/api/clients', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setClients(data.clients || [])
      })
      .catch(() => {
        if (!cancelled) setClients([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (clients === null) return <div className="dashboard-empty">A carregar…</div>

  // Mesmo fallback demo do legado quando não há clientes.
  const source = clients.length ? clients : [{ id: 'demo-1', name: 'Contrato Demo UPS' }, { id: 'demo-2', name: 'Cliente Industrial' }]

  return (
    <>
      {source.slice(0, 4).map((c, idx) => {
        const hours = Math.max(4, Math.round((otsCount + idx + 1) * 2.4))
        const materials = 280 + idx * 160
        const revenue = 1800 + idx * 950
        const margin = revenue - materials - hours * 42
        const marginPct = Math.max(12, Math.min(100, Math.round((Math.max(margin, 0) / revenue) * 100)))
        return (
          <div className="dashboard-profit-row" key={c.id}>
            <div className="dashboard-profit-row__body">
              <div className="dashboard-profit-row__title">{c.name || 'Cliente'}</div>
              <div className="dashboard-profit-row__meta">
                Receita {formatCurrency(revenue)} · {hours}h · Materiais {formatCurrency(materials)}
              </div>
              <div className="dashboard-profit-row__bar">
                <span style={{ width: `${marginPct}%` }} />
              </div>
            </div>
            <div className={`dashboard-profit-row__value mono ${margin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(margin)}
            </div>
          </div>
        )
      })}
    </>
  )
}

// ── Automação: Workflow de Aprovação (estático, igual ao legado) ──

export function ApprovalWorkflows() {
  const workflows = [
    { title: 'OT > €500', status: 'Enviar gestor → Aprovar → Executar', icon: 'fa-user-check' },
    { title: 'Peça crítica', status: 'Aprovação cliente → Validar → Executar', icon: 'fa-cart-shopping' },
  ]
  return (
    <>
      {workflows.map((w) => (
        <div className="dashboard-widget-row" key={w.title}>
          <div>
            <div className="dashboard-widget-row__title">{w.title}</div>
            <div className="dashboard-widget-row__meta">{w.status}</div>
          </div>
          <div className="dashboard-widget-row__value">
            <i className={`fas ${w.icon} text-purple-300`} />
          </div>
        </div>
      ))}
    </>
  )
}

// ── Automação: Notificações Inteligentes ──

export function SmartNotifications() {
  const [notifications, setNotifications] = useState<NotificationSummary[] | null>(null)

  useEffect(() => {
    let cancelled = false
    apiClient<{ notifications: NotificationSummary[] }>('/api/notifications', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setNotifications((data.notifications || []).slice(0, 5))
      })
      .catch(() => {
        if (!cancelled) setNotifications([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (notifications === null) return <div className="dashboard-empty">A carregar…</div>
  if (!notifications.length) return <div className="dashboard-empty">Sem notificações ativas.</div>

  return (
    <>
      {notifications.map((n) => {
        const isRead = !!n.read_at
        return (
          <div className="dashboard-widget-row" key={n.id} style={{ cursor: 'default' }}>
            <div>
              <div className="dashboard-widget-row__title">{n.title || 'Notificação'}</div>
              <div className="dashboard-widget-row__meta">
                {isRead ? 'Lida' : 'Nova'} · {n.type || 'Sistema'}
              </div>
            </div>
            <span className={`badge ${isRead ? 'badge-blue' : 'badge-yellow'}`}>{isRead ? 'Lida' : 'Nova'}</span>
          </div>
        )
      })}
    </>
  )
}

// ── Automação: Stock Premium (dados fixos/demo, igual ao legado) ──

export function StockDashboard() {
  const rows: [string, string][] = [
    ['Armazém Central', '128 peças'],
    ['Reservas para OTs', '6 reservas'],
    ['Stock mínimo', '3 alertas'],
    ['Entradas/Saídas', '24 movimentos'],
  ]
  return (
    <>
      {rows.map(([label, value]) => (
        <div className="dashboard-widget-row" key={label}>
          <div>
            <div className="dashboard-widget-row__title">{label}</div>
            <div className="dashboard-widget-row__meta">Atualização operacional</div>
          </div>
          <div className="dashboard-widget-row__value mono">{value}</div>
        </div>
      ))}
    </>
  )
}

// ── Comercial: Compras e Fornecedores ──

export function PurchaseDashboard() {
  const [rows, setRows] = useState<[string, string, string][] | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      apiClient<{ purchaseOrders: PurchaseOrderRaw[] }>('/api/purchase-orders', { headers: authHeaders() }).catch(() => ({ purchaseOrders: [] })),
      apiClient<{ suppliers: SupplierRaw[] }>('/api/suppliers', { headers: authHeaders() }).catch(() => ({ suppliers: [] })),
    ]).then(([poData, supplierData]) => {
      if (cancelled) return
      const purchases = (poData.purchaseOrders || []).map((po) => PURCHASE_STATUS_MAP[po.status || ''] || po.status || 'Aprovação')
      const pending = purchases.filter((status) => !isPurchaseReceived(status)).length
      const received = purchases.filter((status) => isPurchaseReceived(status)).length
      const approvedSuppliers = (supplierData.suppliers || []).filter((s) => !!s.active).length
      setRows([
        ['Pedidos de compra', `${purchases.length} total`, 'badge-blue'],
        ['Aprovações pendentes', `${pending} pendente(s)`, pending ? 'badge-yellow' : 'badge-green'],
        ['Receção de material', `${received} recebida(s)`, 'badge-green'],
        ['Fornecedores homologados', `${approvedSuppliers} ativo(s)`, 'badge-purple'],
      ])
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (rows === null) return <div className="dashboard-empty">A carregar…</div>

  return (
    <>
      {rows.map(([label, value, badge]) => (
        <div className="dashboard-widget-row" key={label}>
          <div>
            <div className="dashboard-widget-row__title">{label}</div>
            <div className="dashboard-widget-row__meta">Pipeline comercial</div>
          </div>
          <span className={`badge ${badge}`}>{value}</span>
        </div>
      ))}
    </>
  )
}

// ── Comercial: Contratos de Manutenção ──

const DEFAULT_CONTRACTS = [
  { client: 'Contrato UPS', sla: '4h', hoursIncluded: 40, preventivesIncluded: 12, renewal: 'automática' },
  { client: 'Cliente Industrial', sla: '8h', hoursIncluded: 24, preventivesIncluded: 6, renewal: '30 dias antes' },
]

export function ContractsDashboard() {
  const [contracts, setContracts] = useState<ContractRaw[] | null>(null)

  useEffect(() => {
    let cancelled = false
    apiClient<{ contracts: ContractRaw[] }>('/api/contracts', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setContracts(data.contracts || [])
      })
      .catch(() => {
        if (!cancelled) setContracts([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (contracts === null) return <div className="dashboard-empty">A carregar…</div>

  if (contracts.length) {
    const rows = contracts.slice(0, 3).map((ct) => ({
      client: ct.client_name || 'Cliente',
      hoursIncluded: ct.sla_hours ?? 0,
      // NOTA: o backend real de contratos não tem um campo equivalente a "preventivas incluídas" — o
      // próprio legado já mostra "undefined preventivas" quando usa contratos reais (só o fallback de
      // demonstração tem esse campo). Preservamos esse comportamento tal como está, sem o "corrigir".
      preventivesIncluded: undefined as number | undefined,
      renewal: ct.end_date || '—',
      sla: ct.sla_hours ? `${ct.sla_hours}h SLA` : 'SLA',
    }))
    return (
      <>
        {rows.map((c, idx) => (
          <div className="dashboard-widget-row" key={idx}>
            <div>
              <div className="dashboard-widget-row__title">{c.client}</div>
              <div className="dashboard-widget-row__meta">
                {c.hoursIncluded}h incluídas · {String(c.preventivesIncluded)} preventivas · Renovação {c.renewal}
              </div>
            </div>
            <span className="badge badge-green">{c.sla}</span>
          </div>
        ))}
      </>
    )
  }

  return (
    <>
      {DEFAULT_CONTRACTS.map((c, idx) => (
        <div className="dashboard-widget-row" key={idx}>
          <div>
            <div className="dashboard-widget-row__title">{c.client}</div>
            <div className="dashboard-widget-row__meta">
              {c.hoursIncluded}h incluídas · {c.preventivesIncluded} preventivas · Renovação {c.renewal}
            </div>
          </div>
          <span className="badge badge-green">{c.sla}</span>
        </div>
      ))}
    </>
  )
}

// ── Base de Conhecimento (preview) ──

interface KnowledgeArticleRaw {
  id: string
  title: string | null
  category: { name: string | null } | null
}

export function KnowledgePreview() {
  const [articles, setArticles] = useState<KnowledgeArticleRaw[] | null>(null)

  useEffect(() => {
    let cancelled = false
    apiClient<{ articles: KnowledgeArticleRaw[] }>('/api/knowledge', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setArticles(data.articles || [])
      })
      .catch(() => {
        if (!cancelled) setArticles([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (articles === null) return <div className="dashboard-empty">A carregar…</div>
  if (!articles.length) return <div className="dashboard-empty">Ainda não existem artigos técnicos publicados.</div>

  const recent = articles.slice(-3).reverse()
  return (
    <div className="dashboard-knowledge-list">
      {recent.map((article) => (
        <div className="dashboard-knowledge-pill" key={article.id}>
          <div className="dashboard-knowledge-pill__title">{article.title || 'Artigo técnico'}</div>
          <div className="dashboard-knowledge-pill__meta">{article.category?.name || 'Base de conhecimento'}</div>
        </div>
      ))}
    </div>
  )
}


// ── Comercial: Faturação ──

const DEFAULT_BILLING_DOCS = [
  { id: 'ORC-001', type: 'Orçamento', source: 'Horas + material UPS', value: 1250 },
  { id: 'FAT-001', type: 'Fatura', source: 'Contrato mensal', value: 1800 },
  { id: 'REL-001', type: 'Relatório', source: 'Intervenção preventiva', value: 0 },
]

export function BillingDashboard() {
  const [quotes, setQuotes] = useState<QuoteRaw[] | null>(null)

  useEffect(() => {
    let cancelled = false
    apiClient<{ quotes: QuoteRaw[] }>('/api/quotes', { headers: authHeaders() })
      .then((data) => {
        if (!cancelled) setQuotes(data.quotes || [])
      })
      .catch(() => {
        if (!cancelled) setQuotes([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (quotes === null) return <div className="dashboard-empty">A carregar…</div>

  const docs = quotes.length
    ? quotes.slice(-4).reverse().map((q) => ({
        id: q.reference || q.id,
        type: 'Orçamento',
        source: q.description || 'Orçamento',
        value: Number(q.amount || 0),
      }))
    : DEFAULT_BILLING_DOCS.slice(-4).reverse()

  return (
    <>
      {docs.map((d, idx) => (
        <div className="dashboard-widget-row" key={idx}>
          <div>
            <div className="dashboard-widget-row__title">
              {d.type} {d.id}
            </div>
            <div className="dashboard-widget-row__meta">{d.source}</div>
          </div>
          <span className="dashboard-widget-row__value mono">{formatCurrency(d.value)}</span>
        </div>
      ))}
    </>
  )
}
