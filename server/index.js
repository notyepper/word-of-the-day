import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  createUser,
  defaultAppState,
  findUserById,
  findUserByUsername,
  updateUserState,
} from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const JWT_SECRET = process.env.JWT_SECRET || 'wordly-dev-secret-change-in-production'
const PORT = Number(process.env.PORT) || 3001

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

function authMiddleware(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

function validateCredentials(username, password) {
  if (!username || !password) return 'Username and password are required'
  if (username.length < 3) return 'Username must be at least 3 characters'
  if (password.length < 6) return 'Password must be at least 6 characters'
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return 'Username: letters, numbers, underscore only'
  return null
}

app.post('/api/auth/signup', async (req, res) => {
  const { username, password } = req.body ?? {}
  const err = validateCredentials(username, password)
  if (err) return res.status(400).json({ error: err })
  if (findUserByUsername(username)) return res.status(409).json({ error: 'Username already taken' })

  const passwordHash = await bcrypt.hash(password, 10)
  const user = createUser(username.trim(), passwordHash, defaultAppState())
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '365d' })
  res.json({ token, username: user.username, state: user.state })
})

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body ?? {}
  const err = validateCredentials(username, password)
  if (err) return res.status(400).json({ error: err })

  const user = findUserByUsername(username)
  if (!user) return res.status(401).json({ error: 'Invalid username or password' })

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) return res.status(401).json({ error: 'Invalid username or password' })

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '365d' })
  res.json({ token, username: user.username, state: user.state })
})

app.get('/api/state', authMiddleware, (req, res) => {
  const user = findUserById(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json(user.state)
})

app.put('/api/state', authMiddleware, (req, res) => {
  const user = findUserById(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })

  const body = req.body ?? {}
  const state = {
    startTimestamp: body.startTimestamp ?? user.state.startTimestamp,
    onboardingComplete: Boolean(body.onboardingComplete),
    vocabularyLevel: Math.max(1, Math.min(5, Number(body.vocabularyLevel) || 3)),
    learnedWordIds: Array.isArray(body.learnedWordIds) ? body.learnedWordIds : [],
    lastSeenPeriod: body.lastSeenPeriod ?? null,
    lastPeriodQuizCompleted: body.lastPeriodQuizCompleted ?? null,
    quizStats: body.quizStats ?? { correct: 0, total: 0 },
  }

  updateUserState(req.user.id, state)
  res.json({ ok: true, state })
})

app.get('/api/health', (_req, res) => res.json({ ok: true }))

const distPath = path.join(__dirname, '..', 'dist')
app.use(express.static(distPath))
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api')) return next()
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) next()
  })
})

app.listen(PORT, () => {
  console.log(`Wordly API running on http://localhost:${PORT}`)
})
