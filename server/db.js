import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import crypto from 'crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '..', 'data')
const DB_FILE = path.join(DATA_DIR, 'users.json')

export function defaultAppState() {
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

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [] }, null, 2))
  }
}

function readDb() {
  ensureDb()
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
}

function writeDb(db) {
  ensureDb()
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}

export function findUserByUsername(username) {
  const db = readDb()
  return db.users.find((u) => u.username.toLowerCase() === username.toLowerCase())
}

export function findUserById(id) {
  const db = readDb()
  return db.users.find((u) => u.id === id)
}

export function createUser(username, passwordHash, initialState) {
  const db = readDb()
  const user = {
    id: crypto.randomUUID(),
    username,
    passwordHash,
    state: initialState ?? defaultAppState(),
    createdAt: new Date().toISOString(),
  }
  db.users.push(user)
  writeDb(db)
  return user
}

export function updateUserState(userId, state) {
  const db = readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) return null
  user.state = state
  writeDb(db)
  return user.state
}
