import { SEED_WORDS } from '../data/seedWords.ts'
import { sortByDifficulty } from './difficulty.ts'
import { fetchDatamuseCandidates, fetchWordsFromApi } from './dictionary.ts'
import type { Word } from '../types/word.ts'

const BANK_KEY = 'wotd-word-bank'

let cache: Word[] | null = null
let loadPromise: Promise<Word[]> | null = null

export function getCachedWordBank(): Word[] {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(BANK_KEY)
    if (raw) {
      cache = sortByDifficulty(JSON.parse(raw) as Word[])
      return cache
    }
  } catch { /* ignore */ }
  cache = sortByDifficulty([...SEED_WORDS])
  return cache
}

function saveWordBank(words: Word[]): void {
  cache = sortByDifficulty(words)
  localStorage.setItem(BANK_KEY, JSON.stringify(cache))
}

function mergeWords(existing: Word[], incoming: Word[]): Word[] {
  const map = new Map(existing.map((w) => [w.id, w]))
  for (const w of incoming) {
    if (!map.has(w.id)) map.set(w.id, w)
  }
  return sortByDifficulty([...map.values()])
}

/** Load seed words immediately, then expand from online APIs in background. */
export function ensureWordBankLoaded(onUpdate?: () => void): Promise<Word[]> {
  if (loadPromise) return loadPromise

  loadPromise = (async () => {
    let bank = getCachedWordBank()
    if (bank.length <= SEED_WORDS.length) {
      bank = sortByDifficulty([...SEED_WORDS])
      saveWordBank(bank)
    }

    try {
      const [easy, medium, hard] = await Promise.all([
        fetchDatamuseCandidates(4, undefined, 60),
        fetchDatamuseCandidates(1.5, 4, 60),
        fetchDatamuseCandidates(undefined, 1.5, 60),
      ])

      const [easyWords, medWords, hardWords] = await Promise.all([
        fetchWordsFromApi(easy, 25),
        fetchWordsFromApi(medium, 25),
        fetchWordsFromApi(hard, 25),
      ])

      const expanded = mergeWords(bank, [...easyWords, ...medWords, ...hardWords])
      if (expanded.length > bank.length) {
        saveWordBank(expanded)
        bank = expanded
        onUpdate?.()
      }
    } catch { /* offline — seed words still work */ }

    return bank
  })()

  return loadPromise
}

export function getWordById(id: string, bank?: Word[]): Word | undefined {
  const words = bank ?? getCachedWordBank()
  return words.find((w) => w.id === id)
}
