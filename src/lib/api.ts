import { clearSession, getToken, setSession } from './auth.ts'
import type { AppState } from './storage.ts'

type AuthResponse = {
  token: string
  username: string
  state: AppState
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string }
    return data.error ?? `Request failed (${res.status})`
  } catch {
    return `Request failed (${res.status})`
  }
}

export async function signup(username: string, password: string): Promise<AuthResponse> {
  const res = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  const data = (await res.json()) as AuthResponse
  setSession(data.token, data.username)
  return data
}

export async function login(username: string, password: string): Promise<AuthResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  const data = (await res.json()) as AuthResponse
  setSession(data.token, data.username)
  return data
}

export async function fetchRemoteState(): Promise<AppState | null> {
  const token = getToken()
  if (!token) return null

  const res = await fetch('/api/state', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (res.status === 401) {
    clearSession()
    return null
  }
  if (!res.ok) throw new Error(await parseError(res))
  return (await res.json()) as AppState
}

export async function pushRemoteState(state: AppState): Promise<void> {
  const token = getToken()
  if (!token) return

  const res = await fetch('/api/state', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(state),
  })

  if (res.status === 401) {
    clearSession()
    throw new Error('Session expired — please sign in again')
  }
  if (!res.ok) throw new Error(await parseError(res))
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health')
    return res.ok
  } catch {
    return false
  }
}
