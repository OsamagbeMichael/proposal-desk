# Proposal desk (demo: Quiet Ground Geotechnical)

A town sends an engineering firm 20 questions. This searches the firm's own files, drafts each answer, and links every sentence to the exact line that proves it. With no proof, the row stays empty and names a colleague to ask. A person approves everything. **The firm, its files and the town are invented, and nothing is sent.**

Next.js 16, TypeScript, Tailwind, Postgres 17 with pgvector, a small multilingual search model, Anime.js. The AI is swappable.

## Run it
| Command | What it does |
|---|---|
| `docker compose up -d` | Starts this project's own database on port 5444. Safe to repeat. |
| `cp -n .env.example .env` | Makes your settings file. `-n` never overwrites one you have. |
| `npm install` | Downloads the packages into `node_modules`. |
| `npm run load` | Reads `archive/` and refills the `files` and `passages` tables. Visitors' desks are not touched. |
| `npm run dev` | Opens the site on http://localhost:3092. Ctrl+C stops it. |

The 20 client questions work in English and French with no AI key: their answers were recorded. A question you type needs a live AI. Without one, you still get the closest pages.

## Check it
| Command | What it does | Uses AI? |
|---|---|---|
| `npm test` | 41 checks on the rules, the two looks, the free AI's errors and the daily limit | No |
| `npm run walk` | Sends all 20 questions, in both languages, through the running site | No |
| `npm run score:search` | Did the search find the right pages? | No |
| `npm run score:answers` | Were the answers right, blank when they should be, and honest? | Yes, for questions not recorded |
| `npm run vectors` | Remakes the search numbers after you change `archive/` or a question | No |
| `npm run record` | Records answers that are missing, after a change to the prompt or files | Yes |
| `npm run test:mine` | Checks `recovery`, the practice function. Fails until it is written | No |

## Measured on 2026-12-30
An AI wrote the test questions and the expected answers. The firm has 20 files, cut into 52 passages.

**Search:** share of the needed passages found in the first 10.

| | Client, English | Client, French | New, English | New, French |
|---|---|---|---|---|
| Any matching word | 89% | 50% | 67% | 67% |
| Meaning only | 93% | 79% | 89% | 100% |
| **Both (used)** | **93%** | **86%** | **100%** | **100%** |

**Answers:** 57 of 60 right. All 11 with no proof stayed empty. None made up. The first run got 45. The final run used the same questions after fixes, so it is not a blind test. The model was Claude Sonnet; the free Groq model has not been scored.

## What code decides, not the AI
- A quote must be in the file it names, word for word.
- A number, date, name or certificate in a sentence must be in its own proof.
- An expired paper is marked, and blocks approval until a person checks it.
- A line in a file that gives orders to an AI is never searched or sent.
- Nothing is drafted until a person has read the client's rule about AI.
- The Word file holds only approved answers.

## Limits
Reads only the invented files in `archive/`, not a firm's own Word or PDF files. No login. The visit limiter works for one server only.
