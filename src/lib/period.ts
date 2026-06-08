export const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000

export function currentPeriodIndex(startTimestamp: number): number {
  return Math.max(0, Math.floor((Date.now() - startTimestamp) / TWELVE_HOURS_MS))
}

export function periodStartTime(startTimestamp: number, periodIndex: number): number {
  return startTimestamp + periodIndex * TWELVE_HOURS_MS
}

export function periodEndTime(startTimestamp: number, periodIndex: number): number {
  return periodStartTime(startTimestamp, periodIndex) + TWELVE_HOURS_MS
}

export function msUntilNextPeriod(startTimestamp: number): number {
  const idx = currentPeriodIndex(startTimestamp)
  const end = periodEndTime(startTimestamp, idx)
  return Math.max(0, end - Date.now())
}

export function formatCountdown(ms: number): string {
  const totalMin = Math.ceil(ms / 60_000)
  const hours = Math.floor(totalMin / 60)
  const mins = totalMin % 60
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

export function formatPeriodLabel(startTimestamp: number): string {
  const idx = currentPeriodIndex(startTimestamp)
  const start = new Date(periodStartTime(startTimestamp, idx))
  const end = new Date(periodEndTime(startTimestamp, idx))
  const fmt = (d: Date) =>
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return `${fmt(start)} – ${fmt(end)}`
}
