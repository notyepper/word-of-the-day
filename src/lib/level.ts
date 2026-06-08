import { MAX_LEVEL, MIN_LEVEL } from '../types/word.ts'

export function clampLevel(level: number): number {
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, level))
}

/** Map placement quiz score (0–10) to starting level. */
export function levelFromPlacementScore(correct: number, total: number): number {
  const pct = correct / total
  if (pct >= 0.9) return 5
  if (pct >= 0.75) return 4
  if (pct >= 0.55) return 3
  if (pct >= 0.35) return 2
  return 1
}

/** Adjust level after a period-end review quiz. */
export function adjustLevelFromPeriodQuiz(
  currentLevel: number,
  correct: number,
  total: number,
): { level: number; changed: 'up' | 'down' | 'same' } {
  const pct = correct / total
  if (pct >= 0.8 && currentLevel < MAX_LEVEL) {
    return { level: currentLevel + 1, changed: 'up' }
  }
  if (pct < 0.5 && currentLevel > MIN_LEVEL) {
    return { level: currentLevel - 1, changed: 'down' }
  }
  return { level: currentLevel, changed: 'same' }
}
