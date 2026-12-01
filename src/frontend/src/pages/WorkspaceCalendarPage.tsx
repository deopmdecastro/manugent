import { useMemo, useState } from 'react'
import { WorkspaceShell } from '../components/WorkspaceShell'
import { useApi } from '../components/RequireAuth'
import { fmtNumber } from '../utils/workspaceFormat'

/**
 * Calendário (versão React).
 * Grelha mensal construída a partir de /api/calendar-events. Semanas começam
 * à segunda-feira (pt-PT). Cada dia mostra até 3 eventos e o resto em "+N".
 */

type Event = {
  id: string
  title?: string
  type?: string
  start_at?: string | null
  end_at?: string | null
}

type Response = { events?: Event[]; items?: Event[] }

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

const TYPE_TONE: Record<string, string> = {
  work_order: 'info',
  preventive: 'ok',
  corrective: 'warn',
  inspection: 'info',
  meeting: 'neutral',
  absence: 'danger',
}

const TYPE_LABELS: Record<string, string> = {
  work_order: 'OT',
  preventive: 'Preventiva',
  corrective: 'Corretiva',
  inspection: 'Inspeção',
  meeting: 'Reunião',
  absence: 'Ausência',
}

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function WorkspaceCalendarPage() {
  const { data, error, loading, reload } = useApi<Response>('/api/calendar-events')
  const today = new Date()
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const [selected, setSelected] = useState<string | null>(isoDay(today))

  const all = useMemo(() => {
    const raw = data?.events ?? data?.items ?? []
    return Array.isArray(raw) ? raw : []
  }, [data])

  const byDay = useMemo(() => {
    const map: Record<string, Event[]> = {}
    all.forEach(ev => {
      if (!ev.start_at) return
      const date = new Date(ev.start_at)
      if (Number.isNaN(date.getTime())) return
      const key = isoDay(date)
      ;(map[key] ||= []).push(ev)
    })
    Object.values(map).forEach(list =>
      list.sort((a, b) => new Date(a.start_at || 0).getTime() - new Date(b.start_at || 0).getTime()),
    )
    return map
  }, [all])

  // Grelha do mês: 6 semanas × 7 dias, começando à segunda-feira
  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1)
    const offset = (first.getDay() + 6) % 7 // segunda = 0
    const start = new Date(cursor.year, cursor.month, 1 - offset)
    return Array.from({ length: 42 }, (_, i) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return {
        date,
        key: isoDay(date),
        inMonth: date.getMonth() === cursor.month,
        isToday: isoDay(date) === isoDay(today),
      }
    })
  }, [cursor, today])

  const monthEvents = all.filter(ev => {
    if (!ev.start_at) return false
    const d = new Date(ev.start_at)
    return d.getFullYear() === cursor.year && d.getMonth() === cursor.month
  }).length

  const selectedEvents = selected ? (byDay[selected] || []) : []

  const shift = (delta: number) => {
    setCursor(prev => {
      const d = new Date(prev.year, prev.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
    setSelected(null)
  }

  const goToday = () => {
    const now = new Date()
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
    setSelected(isoDay(now))
  }

  return (
    <WorkspaceShell
      title="Calendário"
      description="Intervenções agendadas, inspeções e eventos de equipa."
      actions={
        <>
          <button type="button" className="ws-btn ws-btn-ghost" onClick={reload}>
            <i className="fas fa-rotate-right" aria-hidden="true" /> <span>Atualizar</span>
          </button>
          <a className="ws-btn ws-btn-primary" href="/app/?page=calendar">
            <i className="fas fa-plus" aria-hidden="true" /> <span>Novo evento</span>
          </a>
        </>
      }
    >
      {error && (
        <div className="ws-alert" role="alert">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" /> Falha ao carregar eventos ({error}).
        </div>
      )}

      <div className="ws-cal-toolbar">
        <div className="ws-cal-nav">
          <button type="button" className="ws-pager-btn" onClick={() => shift(-1)} aria-label="Mês anterior">
            <i className="fas fa-chevron-left" aria-hidden="true" />
          </button>
          <strong>{MONTHS[cursor.month]} {cursor.year}</strong>
          <button type="button" className="ws-pager-btn" onClick={() => shift(1)} aria-label="Mês seguinte">
            <i className="fas fa-chevron-right" aria-hidden="true" />
          </button>
          <button type="button" className="ws-pager-btn" onClick={goToday}>Hoje</button>
        </div>
        <span className="ws-count">
          {loading ? 'A carregar…' : `${fmtNumber(monthEvents)} eventos em ${MONTHS[cursor.month]}`}
        </span>
      </div>

      <div className="ws-cal">
        {WEEKDAYS.map(day => (
          <div key={day} className="ws-cal-head">{day}</div>
        ))}

        {cells.map(cell => {
          const events = byDay[cell.key] || []
          return (
            <button
              type="button"
              key={cell.key}
              className={[
                'ws-cal-day',
                cell.inMonth ? '' : 'is-outside',
                cell.isToday ? 'is-today' : '',
                events.length ? 'has-events' : '',
                selected === cell.key ? 'is-selected' : '',
              ].filter(Boolean).join(' ')}
              onClick={() => setSelected(cell.key)}
            >
              <span className="ws-cal-num">{cell.date.getDate()}</span>
              <span className="ws-cal-events">
                {events.slice(0, 3).map(ev => (
                  <span key={ev.id} className={`ws-cal-chip ws-tag--${TYPE_TONE[ev.type || ''] || 'info'}`}>
                    {ev.title || 'Evento'}
                  </span>
                ))}
                {events.length > 3 && <span className="ws-cal-more">+{events.length - 3}</span>}
              </span>
            </button>
          )
        })}
      </div>

      <div className="ws-card">
        <div className="ws-card-head">
          <div>
            <h2>Agenda do dia</h2>
            <p>
              {selected
                ? new Date(`${selected}T00:00:00`).toLocaleDateString('pt-PT', {
                    weekday: 'long', day: '2-digit', month: 'long',
                  })
                : 'Seleciona um dia no calendário'}
            </p>
          </div>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="ws-empty">Sem eventos neste dia.</p>
        ) : (
          <ul className="ws-list">
            {selectedEvents.map(ev => {
              const start = new Date(ev.start_at || '')
              const end = ev.end_at ? new Date(ev.end_at) : null
              const time = Number.isNaN(start.getTime())
                ? '—'
                : `${start.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}${end ? `–${end.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}` : ''}`
              return (
                <li key={ev.id}>
                  <div className="ws-list-row">
                    <span className={`ws-list-dot ws-list-dot--${TYPE_TONE[ev.type || ''] || 'info'}`} aria-hidden="true" />
                    <div className="ws-list-main">
                      <strong>{ev.title || 'Evento sem título'}</strong>
                      <span>{TYPE_LABELS[ev.type || ''] || ev.type || 'Evento'}</span>
                    </div>
                    <span className="ws-list-date">{time}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </WorkspaceShell>
  )
}
