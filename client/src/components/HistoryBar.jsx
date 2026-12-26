import { useEffect, useState } from 'react'
import { getHistory } from '../utils/api'
import { uptimeLevel } from '../utils/format'

export default function HistoryBar({ serviceId, refreshKey }) {
  const [history, setHistory] = useState(null)

  useEffect(() => {
    getHistory(serviceId).then(setHistory).catch(() => setHistory(null))
  }, [serviceId, refreshKey])

  if (!history) return <div className="history history--loading" aria-hidden="true" />

  return (
    <div className="history" role="img" aria-label={`Disponibilidad de las últimas ${history.hours} horas`}>
      {history.buckets.map((b) => (
        <span
          key={b.start}
          className={`history__slot history__slot--${uptimeLevel(b.uptime)}`}
          title={`${new Date(b.start).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} · ${b.uptime ?? 'sin datos'}${b.uptime === null ? '' : '%'}`}
        />
      ))}
    </div>
  )
}
