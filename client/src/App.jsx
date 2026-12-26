import { useCallback } from 'react'
import ServiceCard from './components/ServiceCard'
import IpPanel from './components/IpPanel'
import { usePolling } from './usePolling'
import { getIp, getStatus } from './utils/api'
import { timeAgo } from './utils/format'
import { APP_NAME } from './config'

const REFRESH_MS = 30_000

export default function App() {
  const status = usePolling(getStatus, REFRESH_MS)
  const loadIp = useCallback(() => getIp().catch(() => null), [])
  const ip = usePolling(loadIp, REFRESH_MS * 4)

  const services = status.data?.services ?? []
  const down = services.filter((s) => s.status === 'down').length

  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1>{APP_NAME}</h1>
          <p className="page__subtitle">Estado de los servicios de mi servidor casero</p>
        </div>
        {status.data && (
          <p className={`summary ${down ? 'summary--bad' : 'summary--good'}`}>
            {down ? `${down} servicio(s) con problemas` : 'Todo en línea'}
          </p>
        )}
      </header>

      {status.error && <p className="banner">No se pudo contactar la API ({status.error}). Reintentando…</p>}
      {status.data && !status.data.dockerAvailable && services.some((s) => s.container) && (
        <p className="banner banner--soft">No hay datos de Docker; solo se muestran los chequeos HTTP.</p>
      )}

      <IpPanel ip={ip.data} now={status.data ? new Date(status.data.generatedAt).getTime() : 0} />

      <section className="grid">
        {!status.data && !status.error && <p>Cargando…</p>}
        {services.map((s) => (
          <ServiceCard key={s.id} service={s} refreshKey={status.data.generatedAt} />
        ))}
      </section>

      {status.data && <p className="page__footer">Actualizado {timeAgo(status.data.generatedAt)} · se refresca cada 30 s</p>}
    </main>
  )
}
