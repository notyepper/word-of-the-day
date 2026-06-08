import { pushRemoteState } from './api.ts'
import { saveState, type AppState } from './storage.ts'

let syncTimer: ReturnType<typeof setTimeout> | null = null
let syncing = false

/** Save locally immediately, debounce cloud sync. */
export function persistState(state: AppState): void {
  saveState(state)

  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    void syncToCloud(state)
  }, 400)
}

export async function syncToCloud(state: AppState): Promise<void> {
  if (syncing) return
  syncing = true
  try {
    await pushRemoteState(state)
  } catch (err) {
    console.warn('Cloud sync failed:', err)
  } finally {
    syncing = false
  }
}

export async function flushSync(state: AppState): Promise<void> {
  if (syncTimer) clearTimeout(syncTimer)
  await syncToCloud(state)
}
