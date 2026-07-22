/** Format minutes-from-midnight as "9:00 AM". */
export function fmtTime(min: number): string {
  const m = ((min % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const mm = m % 60
  const period = h24 < 12 ? 'AM' : 'PM'
  let h12 = h24 % 12
  if (h12 === 0) h12 = 12
  return `${h12}:${String(mm).padStart(2, '0')} ${period}`
}

/** Format a duration in minutes as "2h 45m" / "45m" / "1h". */
export function fmtDur(min: number): string {
  const m = Math.max(0, Math.round(min))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (h === 0) return `${r}m`
  if (r === 0) return `${h}h`
  return `${h}h ${r}m`
}

/** Format elapsed milliseconds as "0:47:12" for the running timer. */
export function fmtElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

/**
 * Demo clock. The prototype always presents Thursday 10:00 AM of the current
 * week (still ticking live from page load), so the seeded week and the
 * in-progress entry read the same whenever the link is opened.
 */
const DEMO_OFFSET_MS = (() => {
  const real = new Date()
  const anchor = mondayOf(real)
  anchor.setDate(anchor.getDate() + 3) // Thursday of this week
  anchor.setHours(10, 0, 0, 0)
  return anchor.getTime() - real.getTime()
})()

export function demoNow(): Date {
  return new Date(Date.now() + DEMO_OFFSET_MS)
}

/** Monday 00:00 of the week containing d. */
export function mondayOf(d: Date): Date {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - day)
  x.setHours(0, 0, 0, 0)
  return x
}

export function dateForDay(weekStart: Date, day: number): Date {
  const x = new Date(weekStart)
  x.setDate(x.getDate() + day)
  return x
}

/** Absolute Date for a (day, minutes-from-midnight) pair in the displayed week. */
export function dateForDayMin(weekStart: Date, day: number, min: number): Date {
  const x = dateForDay(weekStart, day)
  x.setMinutes(min)
  return x
}

/**
 * Parse a raw digit buffer into 12h time parts, Toggl-mask style.
 * "5" -> 5:00 · "05" -> 5:00 · "052" -> 5:20 · "0520" -> 5:20 · "930" -> 9:30
 * If the first two digits exceed 12 they can't be an hour, so the first digit
 * is the hour and the rest are minutes.
 */
export function parseTimeBuffer(buf: string): { h12: number; m: number } | null {
  if (buf.length === 0) return null
  if (buf.length === 1) return { h12: clampHour(Number(buf)), m: 0 }
  const two = Number(buf.slice(0, 2))
  let h: number
  let mDigits: string
  if (two >= 1 && two <= 12) {
    h = two
    mDigits = buf.slice(2)
  } else {
    h = Number(buf[0])
    mDigits = buf.slice(1)
  }
  const m = Math.min(59, Number(mDigits.padEnd(2, '0') || '0'))
  return { h12: clampHour(h), m }
}

function clampHour(h: number): number {
  if (h === 0) return 12
  return Math.min(12, h)
}

/** Live display of a partially typed buffer, e.g. "052" -> "5:2". */
export function displayTimeBuffer(buf: string): string {
  if (buf.length === 0) return ''
  if (buf.length === 1) return buf
  const two = Number(buf.slice(0, 2))
  if (two >= 1 && two <= 12) {
    const rest = buf.slice(2)
    return rest.length ? `${two}:${rest}` : String(two)
  }
  return `${Number(buf[0])}:${buf.slice(1)}`
}

/** Max useful digits for the current buffer (3 when hour is a single digit). */
export function timeBufferCapacity(buf: string): number {
  if (buf.length < 2) return 4
  const two = Number(buf.slice(0, 2))
  return two >= 1 && two <= 12 ? 4 : 3
}

export function toMinutes(h12: number, m: number, period: 'AM' | 'PM'): number {
  const h24 = (h12 % 12) + (period === 'PM' ? 12 : 0)
  return h24 * 60 + m
}

export function splitMinutes(min: number): { h12: number; m: number; period: 'AM' | 'PM' } {
  const mm = ((min % 1440) + 1440) % 1440
  const h24 = Math.floor(mm / 60)
  const period = h24 < 12 ? 'AM' : 'PM'
  let h12 = h24 % 12
  if (h12 === 0) h12 = 12
  return { h12, m: mm % 60, period }
}
