# Wordly

A vocabulary learning app that gives you a new word every 12 hours, tracks what you've learned, and quizzes you to help you remember.

**Live repo:** https://github.com/notyepper/word-of-the-day

## Features

- **Word every 12 hours** — A new word unlocks twice a day, with a countdown to the next one
- **Placement quiz** — On first sign-up, a short quiz sets your starting vocabulary level (Beginner → Expert)
- **Adaptive difficulty** — Words are matched to your level; harder words unlock as you improve
- **Period reviews** — At the start of each new 12-hour session, review last period's words
  - Score **80%+** to level up
  - Below **50%** may lower your level
- **Practice quizzes** — Test yourself on your full library anytime
- **Account-based progress** — Library, level, and stats are saved to your account (not just the browser)
- **Online word bank** — Pulls definitions from the [Free Dictionary API](https://dictionaryapi.dev/) and word frequency data from [Datamuse](https://www.datamuse.com/api/)

## Tech stack

| Layer | Tools |
|-------|-------|
| Frontend | TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Auth | JWT + bcrypt |
| Storage | JSON file database (`data/users.json`) |

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+

### Install and run

```bash
git clone https://github.com/notyepper/word-of-the-day.git
cd word-of-the-day
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

This starts both:
- **API server** on port `3001`
- **Vite dev server** on port `5173` (proxies `/api` to the backend)

### Production

```bash
npm run build
npm start
```

Serves the built app and API on port `3001`.

## How it works

1. **Create an account** — Username and password (min 6 characters)
2. **Take the placement quiz** — 10 words across difficulty levels determine your starting level
3. **Learn each session's word** — Automatically added to your library
4. **Complete period reviews** — Required when a new 12-hour session begins (after your first)
5. **Practice anytime** — Use the Quiz tab to review all learned words

### Difficulty levels

| Level | Label | Word difficulty |
|-------|-------|-----------------|
| 1 | Beginner | Easy, everyday words |
| 2 | Elementary | Slightly more advanced |
| 3 | Intermediate | Standard vocabulary |
| 4 | Advanced | Less common words |
| 5 | Expert | Rare, challenging vocabulary |

Words are scored 1–10 using word length, syllables, definition complexity, and corpus frequency, then matched to your level.

## Project structure

```
word-of-the-day/
├── server/          # Express API (auth + user state)
├── src/
│   ├── app.ts       # Main UI
│   ├── data/        # Seed vocabulary
│   └── lib/         # Auth, quiz, word bank, sync
├── data/            # User data (gitignored, created at runtime)
└── dist/            # Production build output
```

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | API server port |
| `JWT_SECRET` | dev default | Secret for signing auth tokens — **change in production** |

## License

MIT
