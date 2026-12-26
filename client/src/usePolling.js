import { useEffect, useState } from 'react'

// Llama a `load` cada `intervalMs` y pausa cuando la pestaña está oculta.
// `load` debe ser estable (definida fuera del componente o con useCallback).
export function usePolling(load, intervalMs) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (document.hidden) return
      try {
        const result = await load()
        if (!cancelled) { setData(result); setError(null) }
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    run()
    const timer = setInterval(run, intervalMs)
    document.addEventListener('visibilitychange', run)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', run)
    }
  }, [load, intervalMs])

  return { data, error }
}
