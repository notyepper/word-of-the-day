import { filterByLevel } from './difficulty.ts'
import { currentPeriodIndex } from './period.ts'
import type { AppState } from './storage.ts'
import { getCachedWordBank, getWordById } from './wordBank.ts'
import type { Word } from '../types/word.ts'

export function getPeriodWord(state: AppState, bank?: Word[]): Word | null {
  const words = bank ?? getCachedWordBank()
  const periodIdx = currentPeriodIndex(state.startTimestamp)
  const pool = filterByLevel(
    words.filter((w) => !state.learnedWordIds.includes(w.id)),
    state.vocabularyLevel,
  )

  const fallback = filterByLevel(words, state.vocabularyLevel)
  const source = pool.length > 0 ? pool : fallback
  if (source.length === 0) return words[periodIdx % words.length] ?? null

  const index = periodIdx % source.length
  return source[index]!
}

export function getLearnedWords(state: AppState, bank?: Word[]): Word[] {
  const words = bank ?? getCachedWordBank()
  return state.learnedWordIds
    .map((id) => getWordById(id, words))
    .filter((w): w is Word => w !== undefined)
}

export function markWordLearned(state: AppState, wordId: string): AppState {
  if (state.learnedWordIds.includes(wordId)) return state
  return { ...state, learnedWordIds: [...state.learnedWordIds, wordId] }
}

export function needsPeriodQuiz(state: AppState): boolean {
  const period = currentPeriodIndex(state.startTimestamp)
  if (period === 0) return false
  if (state.learnedWordIds.length < 2) return false
  const prevPeriod = period - 1
  return state.lastPeriodQuizCompleted !== prevPeriod
}

export function formatNow(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}
