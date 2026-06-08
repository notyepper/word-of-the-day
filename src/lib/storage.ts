const STORAGE_KEY = 'wotd-app-state-v2'

export type AppState = {
  startTimestamp: number
  onboardingComplete: boolean
  vocabularyLevel: number
  learnedWordIds: string[]
  lastSeenPeriod: number | null
  lastPeriodQuizCompleted: number | null
  quizStats: { correct: number; total: number }
}

function defaultState(): AppState {
  return {
    startTimestamp: Date.now(),
    onboardingComplete: false,
    vocabularyLevel: 3,
    learnedWordIds: [],
    lastSeenPeriod: null,
    lastPeriodQuizCompleted: null,
    quizStats: { correct: 0, total: 0 },
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    return {
      startTimestamp: parsed.startTimestamp ?? Date.now(),
      onboardingComplete: parsed.onboardingComplete ?? false,
      vocabularyLevel: clamp(parsed.vocabularyLevel ?? 3, 1, 5),
      learnedWordIds: Array.isArray(parsed.learnedWordIds) ? parsed.learnedWordIds : [],
      lastSeenPeriod: parsed.lastSeenPeriod ?? null,
      lastPeriodQuizCompleted: parsed.lastPeriodQuizCompleted ?? null,
      quizStats: parsed.quizStats ?? { correct: 0, total: 0 },
    }
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}
