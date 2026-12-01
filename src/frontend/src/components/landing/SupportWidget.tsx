import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../contexts/LanguageContext'
import { ChatMarkdown, useAiChat } from '../chat/useAiChat'

export function SupportWidget() {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const chat = useAiChat({
    scope: 'public_support',
    sessionKey: 'manugent-public-support-session',
    storageKey: 'manugent-public-support-history',
    persist: true,
  })

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [chat.messages, chat.sending, open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    const timer = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 200)
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer) }
  }, [open])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void chat.send()
    }
  }

  const copyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1600)
    } catch { /* clipboard indisponível */ }
  }

  return (
    <div className="l-support">
      {open && (
        <div className="l-support-panel" role="dialog" aria-modal="false" aria-label={t.support.panelTitle}>
          <div className="l-support-panel-header">
            <div className="l-support-panel-header-icon">
              <i className="fas fa-robot" />
            </div>
            <div className="l-support-panel-header-copy">
              <strong>{t.support.panelTitle}</strong>
              <span>
                {chat.mode === 'local' ? (t.support.localMode ?? 'Base de conhecimento local') : t.support.panelSubtitle}
              </span>
            </div>
            <button
              type="button"
              className="l-support-close"
              onClick={() => setOpen(false)}
              aria-label={t.support.close}
            >
              <i className="fas fa-xmark" />
            </button>
          </div>

          <div className="l-support-panel-body" ref={listRef}>
            <div className="l-support-msg l-support-msg-assistant">
              <ChatMarkdown text={t.support.welcomeMessage} />
            </div>

            {chat.messages.map(m => (
              <div key={m.id} className={`l-support-msg l-support-msg-${m.role}${m.failed ? ' is-failed' : ''}`}>
                {m.role === 'assistant'
                  ? (m.content ? <ChatMarkdown text={m.content} /> : null)
                  : m.content}
                {m.role === 'assistant' && m.content && !m.pending && (
                  <div className="l-support-msg-tools">
                    <button
                      type="button"
                      className="l-support-tool"
                      onClick={() => copyMessage(m.id, m.content)}
                      title={t.support.copy ?? 'Copiar'}
                    >
                      <i className={`fas ${copiedId === m.id ? 'fa-check' : 'fa-copy'}`} />
                      {copiedId === m.id ? (t.support.copied ?? 'Copiado') : (t.support.copy ?? 'Copiar')}
                    </button>
                  </div>
                )}
              </div>
            ))}

            {chat.sending && (
              <div className="l-support-msg l-support-msg-assistant l-support-msg-thinking">
                <span className="l-support-dot" />
                <span className="l-support-dot" />
                <span className="l-support-dot" />
                <em>{chat.streaming ? (t.support.thinking ?? 'A escrever...') : t.support.thinking}</em>
              </div>
            )}

            {chat.error && (
              <div className="l-support-msg l-support-msg-error">
                <ChatMarkdown text={chat.error} />
                <button type="button" className="l-support-retry" onClick={() => void chat.retry()}>
                  <i className="fas fa-rotate-right" /> {t.support.retry ?? 'Tentar de novo'}
                </button>
              </div>
            )}

            {chat.messages.length === 0 && !chat.sending && (
              <div className="l-support-suggestions">
                {(t.support.suggestions ?? []).map(s => (
                  <button key={s} type="button" className="l-support-chip" onClick={() => void chat.send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="l-support-panel-footer">
            <div className="l-support-input-row">
              <textarea
                ref={inputRef}
                className="l-support-input"
                placeholder={t.support.inputPlaceholder}
                value={chat.input}
                onChange={e => chat.setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={2000}
                aria-label={t.support.inputPlaceholder}
              />
              <button
                type="button"
                className="l-support-send"
                onClick={() => void chat.send()}
                disabled={chat.sending || !chat.input.trim()}
                aria-label={t.support.send}
              >
                <i className={chat.sending ? 'fas fa-spinner fa-spin' : 'fas fa-paper-plane'} />
              </button>
            </div>
            <div className="l-support-panel-meta">
              <p className="l-support-disclaimer">{t.support.disclaimer}</p>
              {chat.messages.length > 0 && (
                <button type="button" className="l-support-clear" onClick={chat.clear}>
                  {t.support.newChat ?? 'Nova conversa'}
                </button>
              )}
            </div>
            <p className="l-support-link">
              <Link to="/ia" onClick={() => setOpen(false)}>
                {t.support.tryDemo ?? 'Experimentar o agente técnico completo'} →
              </Link>
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`l-support-fab${open ? ' is-open' : ''}`}
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-label={t.support.buttonLabel}
      >
        <i className={open ? 'fas fa-xmark' : 'fas fa-headset'} />
        <span>{t.support.buttonLabel}</span>
      </button>
    </div>
  )
}
