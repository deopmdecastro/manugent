import { useState, type FormEvent } from 'react'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'

export interface EquipmentRecord {
  id: string
  client_id: string
  client_name?: string
  code: string
  name: string
  brand: string | null
  model: string | null
  serial: string | null
  location: string | null
  criticality: string | null
  status: string | null
}

export interface ClientOption {
  id: string
  name: string
}

// Portado 1:1 das opções de <select> do legado (#equip-criticality / #equip-status,
// public/app/index.html). Nota: `category` e `installDate` existem no formulário legado mas
// nunca são enviados para a API (ver apiPayload em createEquipment()) — não são campos reais
// persistidos no backend, por isso ficam de fora desta versão "nuclear", tal como o Módulo 5a
// (Edifícios) já tinha deixado de fora fotos/plantas/zonas por não estarem disponíveis ainda.
const CRITICALITY_OPTIONS = ['Crítico', 'Alto', 'Médio', 'Baixo']
const STATUS_OPTIONS = ['Operacional', 'Em manutenção', 'Avaria', 'Desativado']

interface EquipmentFormModalProps {
  equipment: EquipmentRecord | null
  clients: ClientOption[]
  onClose: () => void
  onSaved: (equipment: EquipmentRecord) => void
}

export function EquipmentFormModal({ equipment, clients, onClose, onSaved }: EquipmentFormModalProps) {
  const isEditing = !!equipment
  const [name, setName] = useState(equipment?.name || '')
  const [code, setCode] = useState(equipment?.code || '')
  const [clientId, setClientId] = useState(equipment?.client_id || clients[0]?.id || '')
  const [brand, setBrand] = useState(equipment?.brand || '')
  const [model, setModel] = useState(equipment?.model || '')
  const [serial, setSerial] = useState(equipment?.serial || '')
  const [location, setLocation] = useState(equipment?.location || '')
  const [criticality, setCriticality] = useState(equipment?.criticality || 'Médio')
  const [status, setStatus] = useState(equipment?.status || 'Operacional')
  // GET /api/equipment (get_equipment_with_clients) não devolve `notes`, por isso não há valor
  // anterior para pré-preencher em modo de edição — em vez de arriscar apagar notas existentes
  // com um campo vazio, só se edita notas na criação (mesmo raciocínio de "não simular dados que
  // não temos" já usado no Módulo 3d para os widgets do dashboard).
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nome do equipamento é obrigatório.')
      return
    }
    if (!clientId) {
      setError('Selecione o cliente proprietário.')
      return
    }
    setSaving(true)
    setError('')
    const payload: Record<string, unknown> = {
      name,
      clientId,
      brand,
      model,
      serial,
      location,
      criticality,
      status,
    }
    if (!isEditing) {
      // Tal como no legado: código é opcional, gera-se um a partir do nome/timestamp se ficar em branco.
      payload.code = code.trim() || `EQ-${Date.now().toString(36).toUpperCase()}`
      payload.notes = notes
    } else {
      payload.code = code.trim() || equipment!.code
    }
    try {
      if (isEditing) {
        const { equipment: updated } = await apiClient<{ equipment: EquipmentRecord }>(`/api/equipment/${equipment!.id}`, {
          method: 'PUT',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        })
        onSaved(updated)
      } else {
        const { equipment: created } = await apiClient<{ equipment: EquipmentRecord }>('/api/equipment', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        })
        onSaved(created)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar o equipamento no servidor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-content modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold">{isEditing ? 'Editar Equipamento' : 'Novo Equipamento'}</h2>
            <p className="text-sm text-slate-400 mt-1">Associe o equipamento a um cliente proprietário.</p>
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
              <label className="block text-sm mb-2 text-slate-300">Nome do equipamento *</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: UPS Sala Técnica"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Cliente proprietário *</label>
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
              <label className="block text-sm mb-2 text-slate-300">Código / TAG</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: EQ-001"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Fabricante</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: Schneider Electric"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Modelo</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: Galaxy VS 20kVA"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm mb-2 text-slate-300">Número de série</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: SN123456"
                value={serial}
                onChange={(e) => setSerial(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Localização</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex: Piso 2 - Sala elétrica"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Criticidade</label>
              <select className="input-field" value={criticality} onChange={(e) => setCriticality(e.target.value)}>
                {CRITICALITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2 text-slate-300">Estado</label>
              <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            {!isEditing && (
              <div>
                <label className="block text-sm mb-2 text-slate-300">Notas</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Observações gerais"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            )}
          </div>
          <div className="text-xs text-slate-500">
            Foto, documentos anexados, regra de manutenção preventiva e leituras ainda não estão
            disponíveis nesta versão — seguem num próximo módulo.
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" className="btn-secondary flex-1" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving || clients.length === 0}>
              <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-plus'} />{' '}
              {saving ? 'A guardar…' : 'Guardar equipamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
