import { useState, type FormEvent } from 'react'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'

interface DecommissionModalProps {
  label: string
  endpoint: string // e.g. `/api/clients/${id}`
  onClose: () => void
  onDone: () => void
  /** Valor gravado no campo `status` ao confirmar a baixa. A maioria das entidades usa 'baixa'
   * (clients/buildings/materials), mas equipment usa 'Baixa' (maiúscula) no legado — ver
   * `confirmDecommission()` em public/app/index.html. Default: 'baixa'. */
  statusValue?: string
}

export function DecommissionModal({ label, endpoint, onClose, onDone, statusValue = 'baixa' }: DecommissionModalProps) {
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) {
      setError('Indique o motivo da baixa.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await apiClient(endpoint, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: statusValue, decommissionReason: reason, decommissionedAt: new Date().toISOString() }),
      })
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível registar a baixa.')
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">
            <i className="fas fa-power-off text-orange-400" /> Dar Baixa
          </h2>
          <button className="btn-ghost" onClick={onClose} aria-label="Fechar">
            <i className="fas fa-times" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm">{label}</div>
          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm mb-2 text-slate-300">Motivo da baixa *</label>
            <textarea
              className="input-field"
              rows={4}
              placeholder="Descreva o motivo da desativação/baixa..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" className="btn-secondary flex-1" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              <i className="fas fa-power-off" /> {saving ? 'A confirmar…' : 'Confirmar Baixa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
