export type Word = {
  id: string
  word: string
  partOfSpeech: string
  definition: string
  example: string
  difficulty: number
}

export const LEVEL_LABELS: Record<number, string> = {
  1: 'Beginner',
  2: 'Elementary',
  3: 'Intermediate',
  4: 'Advanced',
  5: 'Expert',
}

export const MAX_LEVEL = 5
export const MIN_LEVEL = 1
