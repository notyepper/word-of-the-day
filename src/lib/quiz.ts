import { getCachedWordBank } from './wordBank.ts'
import type { Word } from '../types/word.ts'

export type QuizQuestion = {
  word: Word
  options: string[]
  correctIndex: number
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

function pickDistractors(correct: Word, pool: Word[], count: number): Word[] {
  const others = pool.filter((w) => w.id !== correct.id)
  return shuffle(others).slice(0, count)
}

export function generateQuiz(learnedWords: Word[], questionCount?: number): QuizQuestion[] {
  if (learnedWords.length < 2) return []

  const count = Math.min(questionCount ?? learnedWords.length, learnedWords.length)
  const selected = shuffle(learnedWords).slice(0, count)
  const bank = getCachedWordBank()

  return selected.map((word) => {
    const optionCount = Math.min(4, learnedWords.length)
    const distractorCount = optionCount - 1
    const distractorPool = learnedWords.length >= 4 ? learnedWords : bank
    const distractors = pickDistractors(word, distractorPool, distractorCount)
    const options = shuffle([word.definition, ...distractors.map((d) => d.definition)])
    const correctIndex = options.indexOf(word.definition)
    return { word, options, correctIndex }
  })
}

export function generatePlacementQuiz(words: Word[]): QuizQuestion[] {
  return shuffle(words).map((word) => {
    const bank = getCachedWordBank()
    const distractors = pickDistractors(word, bank, 3)
    const options = shuffle([word.definition, ...distractors.map((d) => d.definition)])
    return { word, options, correctIndex: options.indexOf(word.definition) }
  })
}
