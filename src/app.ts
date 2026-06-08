import { PLACEMENT_WORDS } from './data/seedWords.ts'
import { levelFromPlacementScore, adjustLevelFromPeriodQuiz } from './lib/level.ts'
import {
  generatePlacementQuiz,
  generateQuiz,
  type QuizQuestion,
} from './lib/quiz.ts'
import {
  currentPeriodIndex,
  formatCountdown,
  formatPeriodLabel,
  msUntilNextPeriod,
} from './lib/period.ts'
import { fetchRemoteState, login, signup } from './lib/api.ts'
import { clearSession, getUsername, isLoggedIn } from './lib/auth.ts'
import { flushSync, persistState } from './lib/sync.ts'
import { loadState, type AppState } from './lib/storage.ts'
import { ensureWordBankLoaded } from './lib/wordBank.ts'
import {
  formatNow,
  getLearnedWords,
  getPeriodWord,
  markWordLearned,
  needsPeriodQuiz,
} from './lib/words.ts'
import { LEVEL_LABELS } from './types/word.ts'
import type { Word } from './types/word.ts'

type Tab = 'today' | 'library' | 'quiz'
type QuizPhase = 'idle' | 'active' | 'results'
type AppMode = 'loading' | 'auth' | 'onboarding' | 'period-quiz' | 'main'
type AuthTab = 'login' | 'signup'

type QuizSession = {
  questions: QuizQuestion[]
  currentIndex: number
  correctCount: number
  answers: (number | null)[]
  isPlacement: boolean
  isPeriodReview: boolean
}

export function initApp(root: HTMLElement): void {
  let state = loadState()
  let mode: AppMode = 'loading'
  let tab: Tab = 'today'
  let quizPhase: QuizPhase = 'idle'
  let quizSession: QuizSession | null = null
  let selectedAnswer: number | null = null
  let showFeedback = false
  let levelChange: 'up' | 'down' | 'same' | null = null
  let bankReady = false
  let authTab: AuthTab = 'login'
  let authError = ''
  let authLoading = false
  let username = getUsername() ?? ''

  function persist(next: AppState): void {
    state = next
    persistState(state)
  }

  async function handleAuthSubmit(form: HTMLFormElement): Promise<void> {
    const data = new FormData(form)
    const user = String(data.get('username') ?? '').trim()
    const pass = String(data.get('password') ?? '')
    authError = ''
    authLoading = true
    render()

    try {
      const result = authTab === 'signup'
        ? await signup(user, pass)
        : await login(user, pass)
      username = result.username
      state = result.state
      persistState(state)
      resolveMode()
    } catch (err) {
      authError = err instanceof Error ? err.message : 'Something went wrong'
    } finally {
      authLoading = false
      render()
    }
  }

  async function handleLogout(): Promise<void> {
    await flushSync(state)
    clearSession()
    username = ''
    state = loadState()
    resetQuiz()
    mode = 'auth'
    authTab = 'login'
    render()
  }

  function resolveMode(): void {
    if (!state.onboardingComplete) {
      mode = 'onboarding'
      return
    }
    if (needsPeriodQuiz(state)) {
      mode = 'period-quiz'
      return
    }
    mode = 'main'
  }

  function ensureCurrentWordLearned(): void {
    const word = getPeriodWord(state)
    if (!word) return
    const period = currentPeriodIndex(state.startTimestamp)
    if (!state.learnedWordIds.includes(word.id)) {
      persist(markWordLearned(state, word.id))
    }
    if (state.lastSeenPeriod !== period) {
      persist({ ...state, lastSeenPeriod: period })
    }
  }

  function startPlacementQuiz(): void {
    const questions = generatePlacementQuiz(PLACEMENT_WORDS)
    quizSession = {
      questions,
      currentIndex: 0,
      correctCount: 0,
      answers: new Array(questions.length).fill(null),
      isPlacement: true,
      isPeriodReview: false,
    }
    quizPhase = 'active'
    selectedAnswer = null
    showFeedback = false
    render()
  }

  function startPeriodQuiz(): void {
    const learned = getLearnedWords(state)
    const questions = generateQuiz(learned, Math.min(5, learned.length))
    if (questions.length === 0) {
      persist({
        ...state,
        lastPeriodQuizCompleted: currentPeriodIndex(state.startTimestamp) - 1,
      })
      mode = 'main'
      render()
      return
    }
    quizSession = {
      questions,
      currentIndex: 0,
      correctCount: 0,
      answers: new Array(questions.length).fill(null),
      isPlacement: false,
      isPeriodReview: true,
    }
    quizPhase = 'active'
    selectedAnswer = null
    showFeedback = false
    levelChange = null
    render()
  }

  function startPracticeQuiz(): void {
    const learned = getLearnedWords(state)
    const questions = generateQuiz(learned)
    if (questions.length === 0) return
    quizSession = {
      questions,
      currentIndex: 0,
      correctCount: 0,
      answers: new Array(questions.length).fill(null),
      isPlacement: false,
      isPeriodReview: false,
    }
    quizPhase = 'active'
    selectedAnswer = null
    showFeedback = false
    render()
  }

  function submitAnswer(): void {
    if (!quizSession || selectedAnswer === null) return
    const q = quizSession.questions[quizSession.currentIndex]!
    if (selectedAnswer === q.correctIndex) quizSession.correctCount++
    quizSession.answers[quizSession.currentIndex] = selectedAnswer
    showFeedback = true
    render()
  }

  function finishQuiz(): void {
    if (!quizSession) return

    if (quizSession.isPlacement) {
      const level = levelFromPlacementScore(quizSession.correctCount, quizSession.questions.length)
      persist({
        ...state,
        onboardingComplete: true,
        vocabularyLevel: level,
      })
      resolveMode()
    } else if (quizSession.isPeriodReview) {
      const result = adjustLevelFromPeriodQuiz(
        state.vocabularyLevel,
        quizSession.correctCount,
        quizSession.questions.length,
      )
      levelChange = result.changed
      persist({
        ...state,
        vocabularyLevel: result.level,
        lastPeriodQuizCompleted: currentPeriodIndex(state.startTimestamp) - 1,
        quizStats: {
          correct: state.quizStats.correct + quizSession.correctCount,
          total: state.quizStats.total + quizSession.questions.length,
        },
      })
      mode = 'main'
    } else {
      persist({
        ...state,
        quizStats: {
          correct: state.quizStats.correct + quizSession.correctCount,
          total: state.quizStats.total + quizSession.questions.length,
        },
      })
    }

    quizPhase = 'results'
    render()
  }

  function nextQuestion(): void {
    if (!quizSession) return
    if (quizSession.currentIndex < quizSession.questions.length - 1) {
      quizSession.currentIndex++
      selectedAnswer = null
      showFeedback = false
      render()
    } else {
      finishQuiz()
    }
  }

  function resetQuiz(): void {
    quizPhase = 'idle'
    quizSession = null
    selectedAnswer = null
    showFeedback = false
    levelChange = null
  }

  function renderWordCard(word: Word, compact = false): string {
    const learned = state.learnedWordIds.includes(word.id)
    return `
      <article class="word-card ${compact ? 'word-card--compact' : ''}">
        <div class="word-card__header">
          <span class="word-card__pos">${word.partOfSpeech}</span>
          <span class="badge badge--difficulty">Lvl ${word.difficulty}</span>
          ${learned ? '<span class="badge badge--learned">Learned</span>' : ''}
        </div>
        <h2 class="word-card__word">${word.word}</h2>
        <p class="word-card__definition">${word.definition}</p>
        <blockquote class="word-card__example">"${word.example}"</blockquote>
      </article>
    `
  }

  function renderLevelBadge(): string {
    const label = LEVEL_LABELS[state.vocabularyLevel] ?? 'Intermediate'
    return `<span class="level-badge" title="Vocabulary level">${label} · L${state.vocabularyLevel}</span>`
  }

  function renderQuizActive(): string {
    if (!quizSession) return ''
    const q = quizSession.questions[quizSession.currentIndex]!
    const progress = ((quizSession.currentIndex + 1) / quizSession.questions.length) * 100
    const title = quizSession.isPlacement
      ? 'Placement Quiz'
      : quizSession.isPeriodReview
        ? 'Period Review'
        : 'Practice Quiz'

    return `
      <section class="view">
        <header class="view__header">
          <p class="eyebrow">${title}</p>
          <h1 class="view__title">Question ${quizSession.currentIndex + 1} of ${quizSession.questions.length}</h1>
        </header>
        <div class="quiz-progress">
          <div class="quiz-progress__bar" style="width: ${progress}%"></div>
        </div>
        <div class="quiz-question">
          <p class="quiz-question__prompt">What does this word mean?</p>
          <h2 class="quiz-question__word">${q.word.word}</h2>
          <span class="word-card__pos">${q.word.partOfSpeech}</span>
        </div>
        <div class="quiz-options">
          ${q.options.map((opt, i) => {
            let cls = 'quiz-option'
            if (showFeedback) {
              if (i === q.correctIndex) cls += ' quiz-option--correct'
              else if (i === selectedAnswer) cls += ' quiz-option--wrong'
            } else if (i === selectedAnswer) {
              cls += ' quiz-option--selected'
            }
            return `<button class="${cls}" data-action="select-answer" data-index="${i}" ${showFeedback ? 'disabled' : ''}>${opt}</button>`
          }).join('')}
        </div>
        ${showFeedback ? `
          <div class="quiz-feedback ${selectedAnswer === q.correctIndex ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
            ${selectedAnswer === q.correctIndex ? 'Correct!' : `Answer: <strong>${q.word.definition}</strong>`}
          </div>
          <button class="btn btn--primary btn--wide" data-action="next-question">
            ${quizSession.currentIndex < quizSession.questions.length - 1 ? 'Next' : 'See Results'}
          </button>
        ` : `
          <button class="btn btn--primary btn--wide" data-action="submit-answer" ${selectedAnswer === null ? 'disabled' : ''}>Check Answer</button>
        `}
      </section>
    `
  }

  function renderQuizResults(): string {
    if (!quizSession) return ''
    const pct = Math.round((quizSession.correctCount / quizSession.questions.length) * 100)

    if (quizSession.isPlacement) {
      return `
        <section class="view">
          <header class="view__header">
            <h1 class="view__title">You're all set!</h1>
            <p class="view__subtitle">Based on your score, we've placed you at:</p>
          </header>
          <div class="level-reveal">
            <span class="level-reveal__number">Level ${state.vocabularyLevel}</span>
            <span class="level-reveal__label">${LEVEL_LABELS[state.vocabularyLevel]}</span>
            <p class="level-reveal__score">${quizSession.correctCount}/${quizSession.questions.length} correct (${pct}%)</p>
          </div>
          <p class="hint">Words will be chosen to match your level. Do well on period reviews to level up!</p>
          <button class="btn btn--primary btn--wide" data-action="enter-app">Start Learning</button>
        </section>
      `
    }

    if (quizSession.isPeriodReview) {
      const levelMsg =
        levelChange === 'up' ? '🎉 Level up! Harder words unlocked.' :
        levelChange === 'down' ? "Level adjusted — we'll ease up a bit." :
        'Level unchanged — keep practicing!'
      return `
        <section class="view">
          <header class="view__header">
            <h1 class="view__title">Period Review Complete</h1>
          </header>
          <div class="quiz-results">
            <div class="quiz-results__score">
              <span class="quiz-results__number">${quizSession.correctCount}</span>
              <span class="quiz-results__divider">/</span>
              <span class="quiz-results__total">${quizSession.questions.length}</span>
            </div>
            <p class="quiz-results__pct">${pct}% correct</p>
            <p class="level-change-msg">${levelMsg}</p>
            <p class="hint">Now at <strong>${LEVEL_LABELS[state.vocabularyLevel]} (L${state.vocabularyLevel})</strong></p>
          </div>
          <button class="btn btn--primary btn--wide" data-action="enter-app">Continue</button>
        </section>
      `
    }

    return `
      <section class="view">
        <header class="view__header"><h1 class="view__title">Quiz Complete</h1></header>
        <div class="quiz-results">
          <div class="quiz-results__score">
            <span class="quiz-results__number">${quizSession.correctCount}</span>
            <span class="quiz-results__divider">/</span>
            <span class="quiz-results__total">${quizSession.questions.length}</span>
          </div>
          <p class="quiz-results__pct">${pct}% correct</p>
        </div>
        <button class="btn btn--primary btn--wide" data-action="retry-practice">Try Again</button>
      </section>
    `
  }

  function renderOnboarding(): string {
    if (quizPhase === 'active') return renderQuizActive()
    if (quizPhase === 'results') return renderQuizResults()

    return `
      <section class="view view--centered">
        <header class="view__header">
          <span class="welcome-icon">📖</span>
          <h1 class="view__title">Welcome to Wordly</h1>
          <p class="view__subtitle">Learn a new word every 12 hours and grow your vocabulary over time.</p>
        </header>
        <div class="onboarding-steps">
          <div class="onboarding-step">
            <span class="onboarding-step__num">1</span>
            <p>Take a quick <strong>placement quiz</strong> (10 words)</p>
          </div>
          <div class="onboarding-step">
            <span class="onboarding-step__num">2</span>
            <p>We recommend words at <strong>your level</strong></p>
          </div>
          <div class="onboarding-step">
            <span class="onboarding-step__num">3</span>
            <p>Pass period reviews to <strong>level up</strong></p>
          </div>
        </div>
        <button class="btn btn--primary btn--wide" data-action="start-placement">Begin Placement Quiz</button>
      </section>
    `
  }

  function renderPeriodQuizPrompt(): string {
    if (quizPhase === 'active') return renderQuizActive()
    if (quizPhase === 'results') return renderQuizResults()

    return `
      <section class="view view--centered">
        <header class="view__header">
          <h1 class="view__title">Period Review</h1>
          <p class="view__subtitle">A new 12-hour session has started! Review last period's words to keep your level.</p>
        </header>
        <div class="period-review-info">
          <p>Score <strong>80%+</strong> to level up · Below <strong>50%</strong> may lower your level</p>
          <p>Current level: <strong>${LEVEL_LABELS[state.vocabularyLevel]} (L${state.vocabularyLevel})</strong></p>
        </div>
        <button class="btn btn--primary btn--wide" data-action="start-period-quiz">Start Period Review</button>
      </section>
    `
  }

  function renderToday(): string {
    ensureCurrentWordLearned()
    const word = getPeriodWord(state)
    const countdown = formatCountdown(msUntilNextPeriod(state.startTimestamp))
    const periodLabel = formatPeriodLabel(state.startTimestamp)
    const learned = state.learnedWordIds.length

    if (!word) {
      return `<section class="view"><div class="empty-state"><p>Loading words…</p></div></section>`
    }

    return `
      <section class="view">
        <header class="view__header">
          <p class="eyebrow">${formatNow()} · ${periodLabel}</p>
          <h1 class="view__title">Word of the Session</h1>
          <p class="view__subtitle">New word in <strong>${countdown}</strong> · ${renderLevelBadge()}</p>
        </header>
        ${renderWordCard(word)}
        <div class="stats-row">
          <div class="stat">
            <span class="stat__value">${learned}</span>
            <span class="stat__label">Words learned</span>
          </div>
          <div class="stat">
            <span class="stat__value">L${state.vocabularyLevel}</span>
            <span class="stat__label">${LEVEL_LABELS[state.vocabularyLevel]}</span>
          </div>
          <div class="stat">
            <span class="stat__value">${state.quizStats.total > 0 ? Math.round((state.quizStats.correct / state.quizStats.total) * 100) + '%' : '—'}</span>
            <span class="stat__label">Quiz accuracy</span>
          </div>
        </div>
        ${learned >= 2 ? `
          <button class="btn btn--primary btn--wide" data-action="go-quiz">Practice quiz (${learned} words)</button>
        ` : `
          <p class="hint">Learn one more word next session to unlock practice quizzes.</p>
        `}
        ${!bankReady ? '<p class="hint hint--loading">Expanding word library from online sources…</p>' : ''}
      </section>
    `
  }

  function renderLibrary(): string {
    const learned = getLearnedWords(state)
    if (learned.length === 0) {
      return `
        <section class="view">
          <header class="view__header">
            <h1 class="view__title">Your Library</h1>
            <p class="view__subtitle">Words you've learned will appear here</p>
          </header>
          <div class="empty-state"><p>No words yet — check today's word!</p></div>
        </section>
      `
    }
    return `
      <section class="view">
        <header class="view__header">
          <h1 class="view__title">Your Library</h1>
          <p class="view__subtitle">${learned.length} word${learned.length === 1 ? '' : 's'} · sorted by difficulty</p>
        </header>
        <div class="word-list">${learned.sort((a, b) => a.difficulty - b.difficulty).map((w) => renderWordCard(w, true)).join('')}</div>
      </section>
    `
  }

  function renderQuizTab(): string {
    if (quizPhase === 'active') return renderQuizActive()
    if (quizPhase === 'results' && quizSession && !quizSession.isPlacement && !quizSession.isPeriodReview) {
      return renderQuizResults()
    }

    const learned = getLearnedWords(state)
    const canQuiz = learned.length >= 2

    return `
      <section class="view">
        <header class="view__header">
          <h1 class="view__title">Practice Quiz</h1>
          <p class="view__subtitle">Test yourself anytime · Period reviews affect your level</p>
        </header>
        ${canQuiz ? `
          <div class="quiz-intro">
            <p>Quiz on <strong>${learned.length}</strong> learned words.</p>
            <p class="quiz-intro__stats">Period reviews (every 12 hrs, 80%+ to level up) are required when a new session starts.</p>
            ${state.quizStats.total > 0 ? `
              <p class="quiz-intro__stats">All-time: ${state.quizStats.correct}/${state.quizStats.total} (${Math.round((state.quizStats.correct / state.quizStats.total) * 100)}%)</p>
            ` : ''}
            <button class="btn btn--primary btn--wide" data-action="start-practice">Start Practice Quiz</button>
          </div>
        ` : `
          <div class="empty-state">
            <p>Need at least <strong>2 learned words</strong> to quiz.</p>
            <p class="hint">A new word arrives every 12 hours!</p>
          </div>
        `}
      </section>
    `
  }

  function renderLoading(): string {
    return `
      <section class="view view--centered">
        <div class="loading-spinner"></div>
        <p class="hint">Loading your account…</p>
      </section>
    `
  }

  function renderAuth(): string {
    return `
      <section class="view view--centered">
        <header class="view__header">
          <span class="welcome-icon">📖</span>
          <h1 class="view__title">Wordly</h1>
          <p class="view__subtitle">Sign in to save your progress across sessions and devices.</p>
        </header>
        <div class="auth-tabs">
          <button class="auth-tab ${authTab === 'login' ? 'auth-tab--active' : ''}" data-action="auth-login-tab" type="button">Sign in</button>
          <button class="auth-tab ${authTab === 'signup' ? 'auth-tab--active' : ''}" data-action="auth-signup-tab" type="button">Create account</button>
        </div>
        <form class="auth-form" id="auth-form">
          <label class="auth-label">
            Username
            <input class="auth-input" name="username" type="text" autocomplete="username" required minlength="3" pattern="[a-zA-Z0-9_]+" placeholder="your_name" />
          </label>
          <label class="auth-label">
            Password
            <input class="auth-input" name="password" type="password" autocomplete="${authTab === 'signup' ? 'new-password' : 'current-password'}" required minlength="6" placeholder="••••••" />
          </label>
          ${authError ? `<p class="auth-error">${authError}</p>` : ''}
          <button class="btn btn--primary btn--wide" type="submit" ${authLoading ? 'disabled' : ''}>
            ${authLoading ? 'Please wait…' : authTab === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p class="hint">Your library, level, and quiz stats are saved to your account.</p>
      </section>
    `
  }

  function render(): void {
    let content = ''
    let showNav = false

    if (mode === 'loading') {
      content = renderLoading()
    } else if (mode === 'auth') {
      content = renderAuth()
    } else if (mode === 'onboarding') {
      content = renderOnboarding()
    } else if (mode === 'period-quiz') {
      content = renderPeriodQuizPrompt()
    } else {
      showNav = true
      content =
        tab === 'today' ? renderToday() :
        tab === 'library' ? renderLibrary() :
        renderQuizTab()
    }

    root.innerHTML = `
      <div class="app">
        ${showNav ? `
          <nav class="nav">
            <button class="nav__brand" data-action="go-today">
              <span class="nav__logo">📖</span>
              <span class="nav__name">Wordly</span>
            </button>
            <div class="nav__right">
              <div class="nav__tabs">
                <button class="nav__tab ${tab === 'today' ? 'nav__tab--active' : ''}" data-action="go-today">Today</button>
                <button class="nav__tab ${tab === 'library' ? 'nav__tab--active' : ''}" data-action="go-library">Library</button>
                <button class="nav__tab ${tab === 'quiz' ? 'nav__tab--active' : ''}" data-action="go-quiz">Quiz</button>
              </div>
              <button class="nav__user" data-action="logout" title="Sign out">${username || 'Account'}</button>
            </div>
          </nav>
        ` : ''}
        <main class="main">${content}</main>
      </div>
    `
    bindEvents()
  }

  function bindEvents(): void {
    root.querySelector('#auth-form')?.addEventListener('submit', (e) => {
      e.preventDefault()
      void handleAuthSubmit(e.target as HTMLFormElement)
    })
    root.querySelector('[data-action="auth-login-tab"]')?.addEventListener('click', () => {
      authTab = 'login'
      authError = ''
      render()
    })
    root.querySelector('[data-action="auth-signup-tab"]')?.addEventListener('click', () => {
      authTab = 'signup'
      authError = ''
      render()
    })
    root.querySelector('[data-action="logout"]')?.addEventListener('click', () => {
      void handleLogout()
    })
    root.querySelector('[data-action="start-placement"]')?.addEventListener('click', startPlacementQuiz)
    root.querySelector('[data-action="start-period-quiz"]')?.addEventListener('click', startPeriodQuiz)
    root.querySelector('[data-action="start-practice"]')?.addEventListener('click', startPracticeQuiz)
    root.querySelector('[data-action="retry-practice"]')?.addEventListener('click', startPracticeQuiz)
    root.querySelector('[data-action="enter-app"]')?.addEventListener('click', () => {
      resetQuiz()
      resolveMode()
      render()
    })
    root.querySelector('[data-action="submit-answer"]')?.addEventListener('click', submitAnswer)
    root.querySelector('[data-action="next-question"]')?.addEventListener('click', nextQuestion)
    root.querySelectorAll('[data-action="select-answer"]').forEach((el) => {
      el.addEventListener('click', () => {
        if (showFeedback) return
        selectedAnswer = Number((el as HTMLElement).dataset.index)
        render()
      })
    })
    root.querySelector('[data-action="go-today"]')?.addEventListener('click', () => {
      tab = 'today'
      if (mode === 'main') resetQuiz()
      render()
    })
    root.querySelector('[data-action="go-library"]')?.addEventListener('click', () => {
      tab = 'library'
      resetQuiz()
      render()
    })
    root.querySelectorAll('[data-action="go-quiz"]').forEach((el) => {
      el.addEventListener('click', () => {
        tab = 'quiz'
        resetQuiz()
        render()
      })
    })
  }

  async function bootstrap(): Promise<void> {
    mode = 'loading'
    render()

    try {
      await ensureWordBankLoaded(() => {
        bankReady = true
        if (mode === 'main') render()
      })

      if (!isLoggedIn()) {
        mode = 'auth'
        render()
        return
      }

      const remote = await fetchRemoteState()
      if (!remote) {
        mode = 'auth'
        render()
        return
      }

      state = remote
      persistState(state)
      resolveMode()
      render()

      setInterval(() => {
        if (mode === 'main' && tab === 'today') render()
      }, 60_000)
    } catch {
      mode = 'auth'
      authError = 'Could not reach the server. Make sure to run npm run dev.'
      render()
    }
  }

  void bootstrap()
}
