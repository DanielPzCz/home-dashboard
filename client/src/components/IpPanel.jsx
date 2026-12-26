import { timeAgo } from '../utils/format'

export default function IpPanel({ ip, now }) {
  if (!ip || !ip.current) return null
  const recent = ip.current.previousIp && now - new Date(ip.current.detectedAt).getTime() < 24 * 3600 * 1000
  return (
    <section className={`ip ${recent ? 'ip--alert' : ''}`} aria-live="polite">
      <div>
        <h2 className="ip__title">IP pública</h2>
        <p className="ip__value">{ip.current.ip}</p>
        <p className="ip__meta">Desde {timeAgo(ip.current.detectedAt, now)}</p>
      </div>
      {recent && (
        <p className="ip__warning">
          La IP cambió (antes {ip.current.previousIp}). Actualiza la lista de acceso de MongoDB Atlas.
        </p>
      )}
    </section>
  )
}
