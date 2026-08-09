import { useState, type FormEvent } from 'react'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'

export interface BuildingRecord {
  id: string
  client_id: string
  name: string
  address: string | null
  city: string | null
  type: string | null
  area_m2: number | null
  description: string | null
  status: string | null
  decommission_reason: string | null
  zones: unknown
}

export interface ClientOption {
  id: string
  name: string
}

const BUILDING_TYPES = [
  { value: 'industrial', label: 'Industrial' },
  { value: 'comercial', label: 'Comercial' },
  { value: 'residencial', label: 'Residencial' },
  { value: 'saude', label: 'Saúde' },
  { value: 'escritorio', label: 'Escritório' },
]

interface BuildingFormModalProps {
  building: BuildingRecord | null
  clients: ClientOption[]
  onClose: () => void
  onSaved: (building: BuildingRecord) => void
}

export function BuildingFormModal({ building, clients, onClose, onSaved }: BuildingFormModalProps) {
  const isEditing = !!building
  const [name, setName] = useState(building?.name || '')
  const [clientId, setClientId] = useState(building?.client_id || clients[0]?.id || '')
  const [type, setType] = useState(building?.type || 'industrial')
  const [areaM2, setAreaM2] = useState(building?.area_m2 != null ? String(building.area_m2) : '')
  const [address, setAddress] = useState(building?.address || '')
  const [description, setDescription] = useState(building?.description || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nome do edifício é obrigatório.')
      return
    }
    if (!clientId) {
      setError('Selecione um cliente associado.')
      return
    }
    setSaving(true)
    setError('')
    const payload = {
      name,
      clientId,
      address,
      type,
      areaM2: areaM2 !== '' ? Number(areaM2) : null,
      description,
    }
    try {
      if (isEditing) {
        const { building: updated } = await apiClient<{ building: BuildingRecord }>(`/api/buildings/${building!.id}`, {
          method: 'PUT',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        })
        onSaved(updated)
      } else {
        const { building: created } = await apiClient<{ building: BuildingRecord }>('/api/buildings', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        })
        onSaved(created)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar o edifício no servidor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-content modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold">{isEditing ? 'Editar Edifício' : 'Novo Edifício / Instalação'}</h2>
            <p className="text-sm text-slate-400 mt-1">Associe uma instalação a um cliente.</p>
          </div>
          <button className="btn-ghost" onClick={onClose} aria-label="Fechar">
            <i className="fas fa-times" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2 text-slate-300">Nome do edifício / instalação *</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: Sede Lisboa, Nave A, Sala UPS"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Cliente associado *</label>
              <select className="input-field" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                {clients.length === 0 && <option value="">— Sem clientes —</option>}
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm mb-2 text-slate-300">Tipo de instalação</label>
              <select className="input-field" value={type} onChange={(e) => setType(e.target.value)}>
                {BUILDING_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Área (m²)</label>
              <input
                type="number"
                min={0}
                step={1}
                className="input-field"
                placeholder="Ex: 1200"
                value={areaM2}
                onChange={(e) => setAreaM2(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Morada / localização</label>
              <input
                type="text"
                className="input-field"
                placeholder="Rua, cidade, piso ou zona"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm mb-2 text-slate-300">Descrição / notas</label>
            <textarea
              className="input-field"
              rows={2}
              placeholder="Observações gerais sobre a instalação (acessos, horários, particularidades técnicas...)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="text-xs text-slate-500">
            Fotos, plantas e zonas técnicas ainda não estão disponíveis nesta versão — seguem num próximo
            módulo.
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" className="btn-secondary flex-1" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving || clients.length === 0}>
              <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-plus'} />{' '}
              {saving ? 'A guardar…' : 'Guardar edifício'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
