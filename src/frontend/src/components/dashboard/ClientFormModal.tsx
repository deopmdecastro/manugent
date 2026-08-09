import { useState, type FormEvent } from 'react'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'

export interface ClientRecord {
  id: string
  name: string
  email: string | null
  phone: string | null
  tax_id: string | null
  sector: string | null
  status: string | null
  active: boolean | null
  since: string | null
  decommission_reason: string | null
  address: string | null
  contract: string | null
  notes: string | null
  image_url: string | null
}

const CONTRACT_OPTIONS = ['Sem contrato', 'Básico', 'Standard', 'Premium']

interface ClientFormModalProps {
  client: ClientRecord | null
  empresaId: string | null | undefined
  onClose: () => void
  onSaved: (client: ClientRecord) => void
}

export function ClientFormModal({ client, empresaId, onClose, onSaved }: ClientFormModalProps) {
  const isEditing = !!client
  const [name, setName] = useState(client?.name || '')
  const [email, setEmail] = useState(client?.email || '')
  const [phone, setPhone] = useState(client?.phone || '')
  const [taxId, setTaxId] = useState(client?.tax_id || '')
  const [sector, setSector] = useState(client?.sector || '')
  const [address, setAddress] = useState(client?.address || '')
  const [contract, setContract] = useState(client?.contract || 'Sem contrato')
  const [notes, setNotes] = useState(client?.notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nome é obrigatório.')
      return
    }
    if (!isEditing && !empresaId) {
      setError('A tua conta não tem uma empresa associada — não é possível criar clientes.')
      return
    }
    setSaving(true)
    setError('')
    try {
      if (isEditing) {
        const { client: updated } = await apiClient<{ client: ClientRecord }>(`/api/clients/${client!.id}`, {
          method: 'PUT',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ name, email, phone, taxId, sector, address, contract, notes }),
        })
        onSaved(updated)
      } else {
        const { client: created } = await apiClient<{ client: ClientRecord }>('/api/clients', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ name, email, phone, taxId, sector, empresaId, address, contract, notes }),
        })
        onSaved(created)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar o cliente.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">{isEditing ? 'Editar Cliente' : 'Novo Cliente'}</h2>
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
          <div>
            <label className="block text-sm mb-2 text-slate-300">Nome da empresa *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Ex: Industrial Lda."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2 text-slate-300">Email</label>
              <input
                type="email"
                className="input-field"
                placeholder="email@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Telefone</label>
              <input
                type="text"
                className="input-field"
                placeholder="+351 000 000 000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2 text-slate-300">NIF</label>
              <input type="text" className="input-field" value={taxId} onChange={(e) => setTaxId(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm mb-2 text-slate-300">Setor</label>
              <input type="text" className="input-field" value={sector} onChange={(e) => setSector(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-sm mb-2 text-slate-300">Morada</label>
            <input
              type="text"
              className="input-field"
              placeholder="Rua, cidade, código postal"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm mb-2 text-slate-300">Contrato de manutenção</label>
            <select className="input-field" value={contract} onChange={(e) => setContract(e.target.value)}>
              {CONTRACT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm mb-2 text-slate-300">Notas</label>
            <textarea
              className="input-field"
              rows={2}
              placeholder="Informações adicionais..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" className="btn-secondary flex-1" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              <i className="fas fa-save" /> {saving ? 'A guardar…' : 'Guardar cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
