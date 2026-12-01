/**
 * Formatação partilhada da área de trabalho (/workspace).
 * Os códigos vêm em inglês da base de dados (in_progress, preventive, high) e
 * têm de aparecer em PT-PT na interface — e num só sítio, para não divergirem
 * entre páginas (no dashboard legado isto estava duplicado em 6 funções).
 */

export type WorkOrder = {
  id: string
  title?: string
  status?: string
  priority?: string
  type?: string
  scheduledFor?: string | null
  createdAt?: string | null
  equipmentName?: string | null
  clientName?: string | null
  teamName?: string | null
  supervisorName?: string | null
  scheduled_date?: string | null
  created_at?: string | null
  equipment?: { name?: string } | null
  technician?: { name?: string } | null
}

export const STATUS_LABELS: Record<string, string> = {
  open: 'Aberta',
  scheduled: 'Agendada',
  assigned: 'Atribuída',
  in_progress: 'Em curso',
  paused: 'Em pausa',
  pending: 'Pendente',
  completed: 'Concluída',
  cancelled: 'Cancelada',
  closed: 'Fechada',
  draft: 'Rascunho',
}

export const TYPE_LABELS: Record<string, string> = {
  preventive: 'Preventiva',
  corrective: 'Corretiva',
  corrective_maintenance: 'Corretiva',
  breakdown: 'Avaria',
  emergency: 'Emergência',
  inspection: 'Inspeção',
  round: 'Ronda',
  checklist: 'Checklist',
  request: 'Pedido',
  installation: 'Instalação',
}

export function labelOf(map: Record<string, string>, value?: string | null): string {
  if (!value) return ''
  return map[value.toLowerCase()] || value
}

export type Tone = 'ok' | 'info' | 'warn' | 'danger' | 'neutral'

export function statusTone(status?: string | null): Tone {
  const s = (status || '').toLowerCase()
  if (s.includes('conclu') || s.includes('fechad') || s === 'completed' || s === 'closed') return 'ok'
  if (s.includes('curso') || s.includes('andamento') || s === 'in_progress') return 'info'
  if (s.includes('atras') || s.includes('urgent') || s.includes('críti') || s.includes('criti')) return 'danger'
  if (s.includes('cancel')) return 'neutral'
  if (s.includes('abert') || s.includes('pendente') || s.includes('agendad') || s === 'open' || s === 'scheduled') return 'warn'
  return 'neutral'
}

const dateFmt = new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short' })
const dateTimeFmt = new Intl.DateTimeFormat('pt-PT', {
  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
})

export function fmtDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateFmt.format(date)
}

export function fmtDateTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFmt.format(date)
}

export function fmtNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat('pt-PT').format(Math.round(Number(value) || 0))
}

export function fmtHours(value: number | null | undefined): string {
  return `${(Number(value) || 0).toFixed(1).replace('.', ',')} h`
}
