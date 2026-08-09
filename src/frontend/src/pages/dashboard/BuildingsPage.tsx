import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'
import { BuildingFormModal, type BuildingRecord, type ClientOption } from '../../components/dashboard/BuildingFormModal'
import { DecommissionModal } from '../../components/dashboard/DecommissionModal'

interface EquipmentSummary {
  id: string
  client_id: string | null
}

function parseZoneCount(zones: unknown): number {
  if (Array.isArray(zones)) return zones.length
  if (typeof zones === 'string') {
    try {
      const parsed = JSON.parse(zones)
      return Array.isArray(parsed) ? parsed.length : 0
    } catch {
      return zones.trim() ? 1 : 0
    }
  }
  return 0
}

export function BuildingsPage() {
  const { hasPermission } = useAuth()
  const [buildings, setBuildings] = useState<BuildingRecord[] | null>(null)
  const [clients, setClients] = useState<ClientOption[]>([])
  const [equipment, setEquipment] = useState<EquipmentSummary[]>([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [formTarget, setFormTarget] = useState<'new' | BuildingRecord | null>(null)
  const [decommissionTarget, setDecommissionTarget] = useState<BuildingRecord | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadBuildings = () => {
    apiClient<{ buildings: BuildingRecord[] }>('/api/buildings', { headers: authHeaders() })
      .then((data) => setBuildings(data.buildings || []))
      .catch(() => setError('Não foi possível carregar os edifícios.'))
  }

  useEffect(() => {
    loadBuildings()
    apiClient<{ clients: ClientOption[] }>('/api/clients', { headers: authHeaders() })
      .then((data) => setClients(data.clients || []))
      .catch(() => setClients([]))
    apiClient<{ equipment: EquipmentSummary[] }>('/api/equipment', { headers: authHeaders() })
      .then((data) => setEquipment(data.equipment || []))
      .catch(() => setEquipment([]))
  }, [])

  const canCreate = hasPermission('buildings:create')
  const canEdit = hasPermission('buildings:edit')
  const canDelete = hasPermission('buildings:delete')

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients])
  const equipmentCountByClient = useMemo(() => {
    const map = new Map<string, number>()
    for (const eq of equipment) {
      if (!eq.client_id) continue
      map.set(eq.client_id, (map.get(eq.client_id) || 0) + 1)
    }
    return map
  }, [equipment])

  const rows = useMemo(() => {
    if (!buildings) return []
    const q = search.trim().toLowerCase()
    if (!q) return buildings
    return buildings.filter((b) => {
      const clientName = clientById.get(b.client_id) || ''
      return [b.name, clientName, b.address].some((field) => (field || '').toLowerCase().includes(q))
    })
  }, [buildings, search, clientById])

  const handleDelete = async (building: BuildingRecord) => {
    if (!window.confirm(`Remover permanentemente o edifício "${building.name}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(building.id)
    try {
      await apiClient(`/api/buildings/${building.id}`, { method: 'DELETE', headers: authHeaders() })
      setBuildings((prev) => (prev ? prev.filter((b) => b.id !== building.id) : prev))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não foi possível remover o edifício no servidor.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6 page-header">
        <div>
          <h1 className="mono">Edifícios</h1>
          <p>Instalações associadas a clientes</p>
        </div>
        {canCreate && (
          <button className="btn-primary" onClick={() => setFormTarget('new')}>
            <i className="fas fa-plus" /> Novo Edifício
          </button>
        )}
      </div>

      <div className="mb-4" style={{ maxWidth: 320 }}>
        <input
          type="text"
          className="input-field"
          placeholder="Pesquisar por nome, cliente ou morada…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="dashboard-empty mb-4">{error}</div>}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4" id="buildings-grid">
        {buildings === null ? (
          <div className="card p-8 text-center text-slate-500" style={{ gridColumn: '1/-1' }}>
            A carregar…
          </div>
        ) : rows.length === 0 ? (
          <div className="card p-8 text-center text-slate-500" style={{ gridColumn: '1/-1' }}>
            <i className="fas fa-building text-3xl mb-3 text-slate-600 block" />
            <p>Nenhum edifício registado.</p>
          </div>
        ) : (
          rows.map((b) => {
            const zoneCount = parseZoneCount(b.zones)
            const equipCount = equipmentCountByClient.get(b.client_id) || 0
            return (
              <div className="card entity-card p-5" key={b.id}>
                <div className="flex items-start gap-3">
                  <div
                    className="entity-avatar"
                    style={{ color: '#86efac', background: 'rgba(34,197,94,0.14)', borderColor: 'rgba(74,222,128,0.18)' }}
                  >
                    <i className="fas fa-building" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold text-lg truncate">{b.name}</div>
                      {b.status === 'baixa' ? (
                        <span className="badge badge-gray text-xs" title={b.decommission_reason || ''}>
                          Baixa
                        </span>
                      ) : (
                        <span className="badge badge-green text-xs">Ativo</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">{clientById.get(b.client_id) || 'Sem cliente'}</div>
                  </div>
                </div>
                <div className="entity-meta">
                  {b.address && (
                    <div>
                      <i className="fas fa-location-dot" />
                      <span className="truncate">{b.address}</span>
                    </div>
                  )}
                  {zoneCount > 0 && (
                    <div>
                      <i className="fas fa-layer-group" />
                      <span className="truncate">{zoneCount} zona(s) técnica(s)</span>
                    </div>
                  )}
                  <div>
                    <i className="fas fa-microchip" />
                    <span>{equipCount} equipamento(s) do cliente</span>
                  </div>
                </div>
                <div className="text-xs text-slate-600 mt-2 mono" title={b.id}>
                  ID: {b.id.slice(0, 8)}
                </div>
                <div className="entity-actions">
                  <a
                    className="btn-primary entity-primary-action flex-1"
                    href="/app/?page=ots"
                    title="Abre a criação de OT no dashboard legado (modal ainda não migrado)"
                  >
                    <i className="fas fa-plus" /> Criar OT
                  </a>
                  {canEdit && (
                    <button className="btn-secondary entity-icon-action" title="Editar edifício" onClick={() => setFormTarget(b)}>
                      <i className="fas fa-pen" />
                    </button>
                  )}
                  {canEdit && b.status !== 'baixa' && (
                    <button
                      className="btn-secondary entity-icon-action"
                      title="Dar baixa"
                      onClick={() => setDecommissionTarget(b)}
                    >
                      <i className="fas fa-power-off text-orange-400" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      className="btn-secondary entity-icon-action entity-danger-action"
                      title="Apagar edifício"
                      disabled={deletingId === b.id}
                      onClick={() => handleDelete(b)}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {formTarget && (
        <BuildingFormModal
          building={formTarget === 'new' ? null : formTarget}
          clients={clients}
          onClose={() => setFormTarget(null)}
          onSaved={(saved) => {
            setBuildings((prev) => {
              if (!prev) return [saved]
              const exists = prev.some((b) => b.id === saved.id)
              return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [...prev, saved]
            })
            setFormTarget(null)
          }}
        />
      )}

      {decommissionTarget && (
        <DecommissionModal
          label={`Edifício: ${decommissionTarget.name}`}
          endpoint={`/api/buildings/${decommissionTarget.id}`}
          onClose={() => setDecommissionTarget(null)}
          onDone={() => {
            setDecommissionTarget(null)
            loadBuildings()
          }}
        />
      )}
    </>
  )
}
