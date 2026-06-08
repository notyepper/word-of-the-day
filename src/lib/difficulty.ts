import type { Word } from '../types/word.ts'

/** Map vocabulary level (1–5) to target difficulty range (1–10). */
export function levelToDifficultyRange(level: number): { min: number; max: number } {
  const ranges: Record<number, { min: number; max: number }> = {
    1: { min: 1, max: 3 },
    2: { min: 2, max: 4 },
    3: { min: 4, max: 6 },
    4: { min: 6, max: 8 },
    5: { min: 8, max: 10 },
  }
  return ranges[level] ?? ranges[3]!
}

export function difficultyToLevel(difficulty: number): number {
  if (difficulty <= 2) return 1
  if (difficulty <= 4) return 2
  if (difficulty <= 6) return 3
  if (difficulty <= 8) return 4
  return 5
}

/** Score word difficulty 1–10 from structural signals + optional corpus frequency. */
export function computeDifficulty(
  word: string,
  definition: string,
  frequency?: number,
): number {
  let score = 0

  const len = word.length
  if (len <= 4) score += 1
  else if (len <= 6) score += 2
  else if (len <= 8) score += 3
  else if (len <= 11) score += 4
  else score += 5

  const syllables = estimateSyllables(word)
  if (syllables <= 2) score += 1
  else if (syllables <= 3) score += 2
  else if (syllables <= 4) score += 3
  else score += 4

  const defWords = definition.split(/\s+/).length
  if (defWords <= 6) score += 0.5
  else if (defWords <= 12) score += 1.5
  else score += 2.5

  if (frequency !== undefined && frequency > 0) {
    if (frequency >= 5) score += 0.5
    else if (frequency >= 2) score += 1.5
    else if (frequency >= 0.5) score += 2.5
    else score += 4
  } else {
    score += 2
  }

  const rareChars = /[qxz]/i.test(word) || word.length > 10
  if (rareChars) score += 0.5

  return Math.min(10, Math.max(1, Math.round(score * 0.55)))
}

function estimateSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (w.length <= 3) return 1
  const groups = w.match(/[aeiouy]+/g)
  let count = groups?.length ?? 1
  if (w.endsWith('e') && count > 1) count--
  if (w.endsWith('le') && w.length > 2) count++
  return Math.max(1, count)
}

export function sortByDifficulty(words: Word[]): Word[] {
  return [...words].sort((a, b) => a.difficulty - b.difficulty || a.word.localeCompare(b.word))
}

export function filterByLevel(words: Word[], level: number): Word[] {
  const { min, max } = levelToDifficultyRange(level)
  return words.filter((w) => w.difficulty >= min && w.difficulty <= max)
}
