import { computeDifficulty } from './difficulty.ts'
import type { Word } from '../types/word.ts'

type DatamuseEntry = { word: string; tags?: string[] }
type DictionaryEntry = {
  word: string
  meanings?: {
    partOfSpeech?: string
    definitions?: { definition?: string; example?: string }[]
  }[]
}

function parseFrequency(tags?: string[]): number | undefined {
  const freqTag = tags?.find((t) => t.startsWith('freq:'))
  if (!freqTag) return undefined
  return parseFloat(freqTag.slice(5))
}

export async function fetchDatamuseCandidates(
  freqMin?: number,
  freqMax?: number,
  max = 80,
): Promise<{ word: string; frequency?: number }[]> {
  const params = new URLSearchParams({ max: String(max), md: 'f' })
  if (freqMin !== undefined) params.set('freq_min', String(freqMin))
  if (freqMax !== undefined) params.set('freq_max', String(freqMax))

  const res = await fetch(`https://api.datamuse.com/words?${params}`)
  if (!res.ok) return []
  const data = (await res.json()) as DatamuseEntry[]
  return data
    .filter((e) => e.word.length >= 4 && e.word.length <= 14 && /^[a-z]+$/i.test(e.word))
    .map((e) => ({ word: e.word, frequency: parseFrequency(e.tags) }))
}

export async function fetchWordDefinition(word: string): Promise<Word | null> {
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
    )
    if (!res.ok) return null
    const data = (await res.json()) as DictionaryEntry[]
    const entry = data[0]
    if (!entry?.meanings?.length) return null

    const meaning = entry.meanings.find((m) => m.definitions?.length) ?? entry.meanings[0]
    const def = meaning?.definitions?.[0]
    if (!def?.definition) return null

    const definition = def.definition.replace(/^\(|\)$/g, '').trim()
    const example = def.example?.replace(/^"|"$/g, '') ?? `The word "${word}" appears in everyday English.`
    const partOfSpeech = meaning?.partOfSpeech ?? 'word'

    return {
      id: word.toLowerCase(),
      word: word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
      partOfSpeech,
      definition,
      example,
      difficulty: computeDifficulty(word, definition),
    }
  } catch {
    return null
  }
}

export async function fetchWordsFromApi(
  candidates: { word: string; frequency?: number }[],
  limit: number,
): Promise<Word[]> {
  const results: Word[] = []
  const seen = new Set<string>()

  for (const { word, frequency } of candidates) {
    if (results.length >= limit) break
    const key = word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const fetched = await fetchWordDefinition(word)
    if (!fetched) continue

    if (frequency !== undefined) {
      fetched.difficulty = computeDifficulty(word, fetched.definition, frequency)
    }
    results.push(fetched)
    await delay(120)
  }

  return results
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
