import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import { useTheme } from '../contexts/ThemeContext'
import { Navbar } from '../components/landing/Navbar'
import { Footer } from '../components/landing/Footer'
import { ChatMarkdown, useAiChat } from '../components/chat/useAiChat'

export function AiDemoPage() {
  const { t } = useLanguage()
  const { theme } = useTheme()
  const page = t.aiPage

  const chat = useAiChat({
    scope: 'landing_ai_demo',
    sessionKey: 'manugent-ai-demo-session',
    storageKey: 'manugent-ai-demo-history',
  })
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [chat.messages, chat.sending])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void chat.send()
    }
  }

  const handleSuggestion = (text: string) => {
    // preventScroll: sem isto o browser faz scroll para o textarea e o topo do
    // chat sai da viewport quando o utilizador clica numa sugestão.
    inputRef.current?.focus({ preventScroll: true })
    void chat.send(text)
  }

  return (
    <div className="l-page ai-demo-page" data-theme={theme}>
      <div className="l-noise" aria-hidden="true" />
      <div className="l-particles" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} className={`l-particle l-particle-${(i % 4) + 1}`} />
        ))}
      </div>

      <Navbar />

      <header className="static-hero">
        <span className="badge badge-primary static-hero-badge">{page.badge}</span>
        <h1 className="static-hero-title">
          {page.titleLine1}
          <br />
          <span className="l-hero-title-gradient">{page.titleGradient}</span>
        </h1>
        <p className="static-hero-desc">{page.desc}</p>
      </header>

      <main className="ai-demo-layout">
        <aside className="ai-demo-side">
          <h2 className="ai-demo-side-title">{page.capabilitiesTitle}</h2>
          <div className="ai-demo-capabilities">
            {page.capabilities.map(cap => (
              <div className="ai-demo-capability" key={cap.title}>
                <div className="ai-demo-capability-icon"><i className={cap.icon} /></div>
                <div>
                  <h3>{cap.title}</h3>
                  <p>{cap.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="ai-demo-suggestions">
            <h3>{page.suggestionsTitle}</h3>
            <div className="ai-demo-suggestions-list">
              {page.suggestions.map(s => (
                <button
                  type="button"
                  key={s}
                  className="ai-demo-chip"
                  onClick={() => handleSuggestion(s)}
                  disabled={chat.sending}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="ai-demo-chat" aria-label={page.chatTitle}>
          <div className="ai-demo-chat-header">
            <div className="ai-demo-chat-header-icon"><i className="fas fa-robot" /></div>
            <div className="ai-demo-chat-header-copy">
              <strong>{page.chatTitle}</strong>
              <span>
                <span className={`ai-demo-status ai-demo-status-${chat.mode ?? 'idle'}`} aria-hidden="true" />
                {chat.mode === 'local'
                  ? (page.localModeNotice ?? 'Base de conhecimento local — configure a chave de IA para o agente completo')
                  : page.chatSubtitle}
              </span>
            </div>
            {chat.messages.length > 0 && (
              <button type="button" className="ai-demo-clear" onClick={chat.clear} title={page.newChat ?? 'Nova conversa'}>
                <i className="fas fa-rotate-left" />
              </button>
            )}
          </div>

          <div className="ai-demo-chat-body" ref={listRef}>
            <div className="l-support-msg l-support-msg-assistant">
              <ChatMarkdown text={page.welcomeMessage} />
            </div>

            {chat.messages.map(m => (
              <div key={m.id} className={`l-support-msg l-support-msg-${m.role}${m.failed ? ' is-failed' : ''}`}>
                {m.role === 'assistant'
                  ? (m.content ? <ChatMarkdown text={m.content} /> : null)
                  : m.content}
              </div>
            ))}

            {chat.sending && (
              <div className="l-support-msg l-support-msg-assistant l-support-msg-thinking">
                <span className="l-support-dot" />
                <span className="l-support-dot" />
                <span className="l-support-dot" />
                <em>{page.thinking}</em>
              </div>
            )}

            {chat.error && (
              <div className="l-support-msg l-support-msg-error">
                <ChatMarkdown text={chat.error} />
                <button type="button" className="l-support-retry" onClick={() => void chat.retry()}>
                  <i className="fas fa-rotate-right" /> {page.retry ?? 'Tentar de novo'}
                </button>
              </div>
            )}
          </div>

          <div className="ai-demo-chat-footer">
            <div className="l-support-input-row">
              <textarea
                ref={inputRef}
                className="l-support-input"
                placeholder={page.inputPlaceholder}
                value={chat.input}
                onChange={e => chat.setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                maxLength={2000}
                aria-label={page.inputPlaceholder}
              />
              <button
                type="button"
                className="l-support-send"
                onClick={() => void chat.send()}
                disabled={chat.sending || !chat.input.trim()}
                aria-label={page.send}
              >
                <i className={chat.sending ? 'fas fa-spinner fa-spin' : 'fas fa-paper-plane'} />
              </button>
            </div>
            <p className="l-support-disclaimer">{page.disclaimer}</p>
          </div>
        </section>
      </main>

      <section className="static-content static-content-narrow">
        <div className="static-card" style={{ marginTop: 8, textAlign: 'center' }}>
          <h2 style={{ marginTop: 0 }}>{page.ctaTitle}</h2>
          <p>{page.ctaDesc}</p>
          <Link to="/login" className="l-btn l-btn-primary l-btn-lg" style={{ marginTop: 12 }}>
            {page.ctaButton} <span className="l-btn-arrow">→</span>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}
