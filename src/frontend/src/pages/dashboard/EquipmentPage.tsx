import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'
import { EquipmentFormModal, type EquipmentRecord, type ClientOption } from '../../components/dashboard/EquipmentFormModal'
import { DecommissionModal } from '../../components/dashboard/DecommissionModal'

// Portado 1:1 de getEquipStatusClass() em public/app/index.html.
function getEquipStatusClass(status: string | null): string {
  const map: Record<string, string> = {
    Operacional: 'badge-green',
    'Em manutenção': 'badge-yellow',
    Avaria: 'badge-red',
    Desativado: 'badge-gray',
    Baixa: 'badge-gray',
  }
  return map[status || ''] || 'badge-gray'
}

export function EquipmentPage() {
  const { hasPermission } = useAuth()
  const [equipment, setEquipment] = useState<EquipmentRecord[] | null>(null)
  const [clients, setClients] = useState<ClientOption[]>([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [formTarget, setFormTarget] = useState<'new' | EquipmentRecord | null>(null)
  const [decommissionTarget, setDecommissionTarget] = useState<EquipmentRecord | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadEquipment = () => {
    apiClient<{ equipment: EquipmentRecord[] }>('/api/equipment', { headers: authHeaders() })
      .then((data) => setEquipment(data.equipment || []))
      .catch(() => setError('Não foi possível carregar os equipamentos.'))
  }

  useEffect(() => {
    loadEquipment()
    apiClient<{ clients: ClientOption[] }>('/api/clients', { headers: authHeaders() })
      .then((data) => setClients(data.clients || []))
      .catch(() => setClients([]))
  }, [])

  const canCreate = hasPermission('equipment:create')
  const canEdit = hasPermission('equipment:edit')
  const canDelete = hasPermission('equipment:delete')

  const rows = useMemo(() => {
    if (!equipment) return []
    const q = search.trim().toLowerCase()
    if (!q) return equipment
    return equipment.filter((e) =>
      [e.name, e.code, e.brand, e.model, e.serial, e.location, e.client_name].some((field) =>
        (field || '').toLowerCase().includes(q)
      )
    )
  }, [equipment, search])

  const handleDelete = async (item: EquipmentRecord) => {
    if (!window.confirm(`Remover permanentemente o equipamento "${item.name}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(item.id)
    try {
      await apiClient(`/api/equipment/${item.id}`, { method: 'DELETE', headers: authHeaders() })
      setEquipment((prev) => (prev ? prev.filter((e) => e.id !== item.id) : prev))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não foi possível remover o equipamento no servidor.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6 page-header">
        <div>
          <h1 className="mono">Equipamentos</h1>
          <p>Parque de equipamentos instalado nos clientes</p>
        </div>
        {canCreate && (
          <button className="btn-primary" onClick={() => setFormTarget('new')}>
            <i className="fas fa-plus" /> Novo Equipamento
          </button>
        )}
      </div>

      <div className="mb-4" style={{ maxWidth: 320 }}>
        <input
          type="text"
          className="input-field"
          placeholder="Pesquisar por nome, código, cliente…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="dashboard-empty mb-4">{error}</div>}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4" id="equipment-grid">
        {equipment === null ? (
          <div className="card p-8 text-center text-slate-500" style={{ gridColumn: '1/-1' }}>
            A carregar…
          </div>
        ) : rows.length === 0 ? (
          <div className="card p-8 text-center text-slate-500" style={{ gridColumn: '1/-1' }}>
            <i className="fas fa-microchip text-3xl mb-3 text-slate-600 block" />
            <p>Nenhum equipamento registado.</p>
          </div>
        ) : (
          rows.map((e) => (
            <div className="card entity-card p-5" key={e.id}>
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(148,163,184,0.1)' }}
                >
                  <i className="fas fa-microchip" style={{ color: '#94a3b8' }} />
                </div>
                <span className={`badge ${getEquipStatusClass(e.status)} text-xs`}>{e.status || '—'}</span>
              </div>
              <div className="font-semibold mb-1">{e.name}</div>
              <div className="text-xs text-slate-400 mb-3">
                {e.brand ? `${e.brand}${e.model ? ' · ' + e.model : ''}` : '—'}
              </div>
              <div className="entity-meta">
                <div>
                  <i className="fas fa-building" />
                  <span className="truncate">{e.client_name || 'Sem cliente'}</span>
                </div>
                <div>
                  <i className="fas fa-location-dot" />
                  <span className="truncate">{e.location || '—'}</span>
                </div>
                {e.criticality && (
                  <div>
                    <i className="fas fa-triangle-exclamation" />
                    <span className="truncate">Criticidade: {e.criticality}</span>
                  </div>
                )}
              </div>
              {e.code && <div className="text-xs text-slate-600 mt-2 mono">{e.code}</div>}
              <div className="text-xs text-slate-600 mt-1 mono" title={e.id}>
                ID: {e.id.slice(0, 8)}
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
                  <button className="btn-secondary entity-icon-action" title="Editar equipamento" onClick={() => setFormTarget(e)}>
                    <i className="fas fa-pen" />
                  </button>
                )}
                {canEdit && e.status !== 'Baixa' && (
                  <button
                    className="btn-secondary entity-icon-action"
                    title="Dar baixa"
                    onClick={() => setDecommissionTarget(e)}
                  >
                    <i className="fas fa-power-off text-orange-400" />
                  </button>
                )}
                {canDelete && (
                  <button
                    className="btn-secondary entity-icon-action entity-danger-action"
                    title="Apagar equipamento"
                    disabled={deletingId === e.id}
                    onClick={() => handleDelete(e)}
                  >
                    <i className="fas fa-trash" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {formTarget && (
        <EquipmentFormModal
          equipment={formTarget === 'new' ? null : formTarget}
          clients={clients}
          onClose={() => setFormTarget(null)}
          onSaved={(saved) => {
            setEquipment((prev) => {
              if (!prev) return [saved]
              const exists = prev.some((e) => e.id === saved.id)
              return exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [...prev, saved]
            })
            setFormTarget(null)
          }}
        />
      )}

      {decommissionTarget && (
        <DecommissionModal
          label={`Equipamento: ${decommissionTarget.name}`}
          endpoint={`/api/equipment/${decommissionTarget.id}`}
          statusValue="Baixa"
          onClose={() => setDecommissionTarget(null)}
          onDone={() => {
            setDecommissionTarget(null)
            loadEquipment()
          }}
        />
      )}
    </>
  )
}
