import HistoryBar from './HistoryBar'
import { ms, percent, timeAgo } from '../utils/format'

const LABELS = { up: 'En línea', down: 'Caído', unknown: 'Sin datos' }

export default function ServiceCard({ service, refreshKey }) {
  const { container } = service
  return (
    <article className={`card card--${service.status}`}>
      <header className="card__header">
        <span className={`dot dot--${service.status}`} aria-hidden="true" />
        <h2 className="card__title">{service.name}</h2>
        <span className="card__badge">{LABELS[service.status]}</span>
      </header>
      {service.description && <p className="card__desc">{service.description}</p>}

      <dl className="card__stats">
        <div><dt>Uptime 24 h</dt><dd>{percent(service.uptime24h)}</dd></div>
        <div><dt>Respuesta</dt><dd>{ms(service.responseMs)}</dd></div>
        <div><dt>Promedio 24 h</dt><dd>{ms(service.avgMs24h)}</dd></div>
      </dl>

      <HistoryBar serviceId={service.id} refreshKey={refreshKey} />

      <footer className="card__footer">
        <span>Revisado {timeAgo(service.lastCheckedAt)}</span>
        {container && (
          <span className={`chip chip--${container.state}`} title={container.status || ''}>
            🐳 {container.name}: {container.state}
          </span>
        )}
      </footer>
      {service.lastError && <p className="card__error">Último error: {service.lastError}</p>}
    </article>
  )
}
