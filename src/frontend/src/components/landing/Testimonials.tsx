import { useLanguage } from '../../contexts/LanguageContext'
import { useRealTestimonials } from '../../hooks/useRealData'

export function Testimonials() {
  const { t } = useLanguage()
  const realTestimonials = useRealTestimonials()

  // Usar testemunhos reais da API; fallback para i18n enquanto carrega ou se falhar
  const items = realTestimonials && realTestimonials.length > 0
    ? realTestimonials.map(item => ({
        quote: item.text,
        name: item.name,
        role: item.role + (item.company ? ` · ${item.company}` : ''),
        rating: item.rating,
      }))
    : t.testimonials.items.map(item => ({ ...item, quote: item.quote, rating: 5 }))

  // Testemunhos aprovados da API. O seed repete o mesmo texto com nomes
  // diferentes (30 linhas → 5 frases distintas), por isso deduplicamos pelo
  // texto normalizado e completamos com os testemunhos do i18n até ter 6
  // cartões — 6 fica equilibrado na grelha de 3 colunas.
  const normalize = (v: string) => v.toLowerCase().replace(/\s+/g, ' ').trim()
  const fallback = t.testimonials.items.map(item => ({ ...item, rating: 5 }))
  const seenQuotes = new Set<string>()
  const unique = [...items, ...fallback].filter(item => {
    const quoteKey = normalize(item.quote)
    if (seenQuotes.has(quoteKey)) return false
    seenQuotes.add(quoteKey)
    return true
  })
  const visible = unique.slice(0, 6)

  return (
    <section id="testimonials" className="l-section">
      <div className="l-section-header l-reveal">
        <span className="l-section-badge">{t.testimonials.badge}</span>
        <h2 className="l-section-title">
          {t.testimonials.titleLine1}
          <br />
          <span className="l-hero-title-gradient">{t.testimonials.titleGradient}</span>
        </h2>
        <p className="l-section-desc">{t.testimonials.desc}</p>
      </div>

      <div className="l-testimonials-grid l-reveal l-reveal-delay-1">
        {visible.map((item, i) => (
          <figure key={i} className="l-testimonial-card">
            <div className="l-testimonial-stars" aria-hidden="true">
              {Array.from({ length: item.rating ?? 5 }).map((_, star) => (
                <i key={star} className="fas fa-star" />
              ))}
            </div>
            <blockquote className="l-testimonial-quote">&ldquo;{item.quote}&rdquo;</blockquote>
            <figcaption className="l-testimonial-author">
              <span className="l-testimonial-avatar" aria-hidden="true">
                {item.name.charAt(0)}
              </span>
              <span className="l-testimonial-author-info">
                <strong>{item.name}</strong>
                <span>{item.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
