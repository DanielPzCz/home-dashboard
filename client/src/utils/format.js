const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

export function timeAgo(iso, now = Date.now()) {
  if (!iso) return 'nunca';
  // Si el reloj del servidor va unos segundos adelantado, no mostrar "dentro de 1 segundo".
  const seconds = Math.min(0, Math.round((new Date(iso).getTime() - now) / 1000));
  if (Math.abs(seconds) < 60) return rtf.format(seconds, 'second');
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}

export const percent = (n) => (n === null || n === undefined ? '—' : `${n}%`);
export const ms = (n) => (n === null || n === undefined ? '—' : `${n} ms`);

export function uptimeLevel(n) {
  if (n === null || n === undefined) return 'none';
  if (n >= 99) return 'good';
  if (n >= 90) return 'warn';
  return 'bad';
}
