import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { apiClient } from '../../services/apiClient'
import { authHeaders } from '../../hooks/useAuth'
import { ClientFormModal, type ClientRecord } from '../../components/dashboard/ClientFormModal'
import { DecommissionModal } from '../../components/dashboard/DecommissionModal'

function initial(name: string): string {
  return (name || 'C').charAt(0).toUpperCase()
}

export function ClientsPage() {
  const { user, hasPermission } = useAuth()
  const [clients, setClients] = useState<ClientRecord[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [formTarget, setFormTarget] = useState<'new' | ClientRecord | null>(null)
  const [decommissionTarget, setDecommissionTarget] = useState<ClientRecord | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = () => {
    apiClient<{ clients: ClientRecord[] }>('/api/clients', { headers: authHeaders() })
      .then((data) => setClients(data.clients || []))
      .catch(() => setError('Não foi possível carregar os clientes.'))
  }

  useEffect(load, [])

  const canCreate = hasPermission('clients:create')
  const canEdit = hasPermission('clients:edit')
  const canDelete = hasPermission('clients:delete')

  const rows = useMemo(() => {
    if (!clients) return []
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      [c.name, c.email, c.phone].some((field) => (field || '').toLowerCase().includes(q)),
    )
  }, [clients, search])

  const handleDelete = async (client: ClientRecord) => {
    if (!window.confirm(`Remover permanentemente o cliente "${client.name}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(client.id)
    try {
      await apiClient(`/api/clients/${client.id}`, { method: 'DELETE', headers: authHeaders() })
      setClients((prev) => (prev ? prev.filter((c) => c.id !== client.id) : prev))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não foi possível apagar o cliente (pode ter edifícios/equipamentos associados — considere "Dar baixa" em vez de apagar).')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6 page-header">
        <div>
          <h1 className="mono">Clientes</h1>
          <p>Carteira de clientes e contratos de manutenção.</p>
        </div>
        {canCreate && (
          <button className="btn-primary" onClick={() => setFormTarget('new')}>
            <i className="fas fa-plus" /> Novo Cliente
          </button>
        )}
      </div>

      <div className="mb-4" style={{ maxWidth: 320 }}>
        <input
          type="text"
          className="input-field"
          placeholder="Pesquisar por nome, email ou telefone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="dashboard-empty mb-4">{error}</div>}

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4" id="clients-grid">
        {clients === null ? (
          <div className="card p-8 text-center text-slate-500" style={{ gridColumn: '1/-1' }}>
            A carregar…
          </div>
        ) : rows.length === 0 ? (
          <div className="card p-8 text-center text-slate-500" style={{ gridColumn: '1/-1' }}>
            <i className="fas fa-briefcase text-3xl mb-3 text-slate-600 block" />
            <p>Nenhum cliente registado.</p>
          </div>
        ) : (
          rows.map((c) => (
            <div className="card entity-card p-5" key={c.id}>
              {c.image_url && <img src={c.image_url} alt={c.name} className="entity-card-cover" />}
              <div className="flex items-start gap-3">
                <div className="entity-avatar">{initial(c.name)}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-lg truncate">
                    {c.name}
                    {c.status === 'baixa' && (
                      <span className="badge badge-gray text-xs" title={c.decommission_reason || ''}>
                        {' '}
                        Baixa
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{c.contract || 'Sem contrato'}</div>
                </div>
              </div>
              <div className="entity-meta">
                {c.email && (
                  <div>
                    <i className="fas fa-envelope" />
                    <span className="truncate">{c.email}</span>
                  </div>
                )}
                {c.phone && (
                  <div>
                    <i className="fas fa-phone" />
                    <span>{c.phone}</span>
                  </div>
                )}
                {c.address && (
                  <div>
                    <i className="fas fa-location-dot" />
                    <span className="truncate">{c.address}</span>
                  </div>
                )}
                {c.tax_id && (
                  <div>
                    <i className="fas fa-id-card" />
                    <span>NIF {c.tax_id}</span>
                  </div>
                )}
              </div>
              <div className="entity-actions justify-end">
                {canEdit && c.status !== 'baixa' && (
                  <button
                    className="btn-secondary entity-icon-action"
                    title="Dar baixa"
                    onClick={() => setDecommissionTarget(c)}
                  >
                    <i className="fas fa-power-off text-orange-400" />
                  </button>
                )}
                {canEdit && (
                  <button className="btn-secondary entity-icon-action" title="Editar cliente" onClick={() => setFormTarget(c)}>
                    <i className="fas fa-pen" />
                  </button>
                )}
                {canDelete && (
                  <button
                    className="btn-secondary entity-icon-action entity-danger-action"
                    title="Apagar cliente"
                    disabled={deletingId === c.id}
                    onClick={() => handleDelete(c)}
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
        <ClientFormModal
          client={formTarget === 'new' ? null : formTarget}
          empresaId={user?.empresaId}
          onClose={() => setFormTarget(null)}
          onSaved={(saved) => {
            setClients((prev) => {
              if (!prev) return [saved]
              const exists = prev.some((c) => c.id === saved.id)
              return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]
            })
            setFormTarget(null)
          }}
        />
      )}

      {decommissionTarget && (
        <DecommissionModal
          label={`Cliente: ${decommissionTarget.name}`}
          endpoint={`/api/clients/${decommissionTarget.id}`}
          onClose={() => setDecommissionTarget(null)}
          onDone={() => {
            setDecommissionTarget(null)
            load()
          }}
        />
      )}
    </>
  )
}
