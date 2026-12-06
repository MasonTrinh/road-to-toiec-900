# Road to TOEIC 900

A personal web app that turns TOEIC course material into something you can actually
study from — searchable theory, flashcards with pronunciation, a vocabulary game, and
listening drills where the audio sits right next to the question.

The source material lives as PDFs and nested audio folders on Google Drive. That is fine
for handing files out, but useless for studying: you cannot fill in the blanks, cannot
look a word up, cannot tell which exercises you already did. This app fixes that.

## Table of contents

- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [Design system](#design-system)
- [Deploying](#deploying)
- [Known gaps](#known-gaps)
- [A note on the material](#a-note-on-the-material)

## How it works

Three layers, deliberately kept apart:

```
Google Drive folder
      │
      │  IMPORT — run locally, once per lesson, slow and messy
      ▼
  scripts/import-day.mjs      crawl Drive, download PDFs + audio, extract images and text
  scripts/transcribe.mjs      whisper.cpp → transcripts of every audio clip
      │
      ▼
  content/<day>/*.json        source of truth — plain JSON, hand-editable, kept on disk only (gitignored)
  public/assets/<day>/        images + audio, local staging only (gitignored)
  npm run push-assets         upload media to the Hugging Face CDN, rewrite refs to CDN URLs
      │
      │  PUSH — upload content to Firestore
      ▼
  Firestore                   content + per-user progress
      │
      ▼
  Next.js app on Vercel       reads content, writes progress
```

The import step is slow and imprecise: it scrapes Drive's HTML, and whisper misspells rare
words. The rendering step has to be fast and correct. Keeping the messy part in a JSON file
you can review means the app never has to care about Drive again.

**Content is static; progress is not.** Lesson content is the same for everybody and barely
changes, so it is committed to the repo and mirrored to Firestore. Progress changes every
few seconds and belongs to one person, so it lives in `localStorage` (written instantly,
works offline) and syncs to Firestore in the background.

**Progress follows the account, not the browser.** A visitor is signed in anonymously so they
can start studying without an account, but an anonymous uid is stored per browser profile and
per origin — so `localhost:3000`, the deployed site, a second Chrome profile and a second
machine are four different learners. Signing in with Google fixes that. When the anonymous
session is the account's first, `linkWithPopup` upgrades it in place and the uid is unchanged,
so the progress document carries over untouched. When the Google account already has a uid
(a second device), the uid changes and `mergeLocalIntoAccount` merges what is on this machine
into the account instead of dropping it.

Two progress documents are merged per id, never document-wide — see
`features/progress/merge.js`, tested by `npm run test:merge`. Document-wide
last-write-wins meant studying on a laptop and then opening
a desktop that had an older copy silently destroyed the laptop's work.

## Getting started

Requirements: Node 20+, and for the import pipeline `poppler`, `ffmpeg` and `whisper-cpp`.

```bash
npm install
cp .env.example .env.local     # Firebase web config, plus HF_TOKEN for push-assets
npm run dev
```

Lesson media is not in git: it lives on the Hugging Face dataset `mhoang0000/toeic900-assets`
and content stores its URLs. Only `npm run push-assets` needs `HF_TOKEN` — a fine-grained token
with write access to that dataset only (huggingface.co/settings/tokens). It expires after a year
unused; on a 401, refresh it there and replace the value in `.env.local`.

`.env.local` is otherwise optional. With no Firebase configuration the app falls back to the JSON
bundled in the repo and stores progress in `localStorage` only — useful for local work.

Two switches in Firebase Console → Authentication → Sign-in method have to be on: **Anonymous**,
so a visitor can study without an account, and **Google**, so progress can follow a person
across devices. Google cannot be enabled from the Admin SDK — it needs an OAuth client, which
the Console creates for you when you toggle it. Add every domain you serve from to
Authentication → Settings → Authorized domains; `localhost` is there by default.

For the import and transcription scripts:

```bash
brew install poppler ffmpeg whisper-cpp
mkdir -p .cache/models
curl -L -o .cache/models/ggml-small.en.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin
```

To push content to Firestore you also need a service account key. Firebase Console →
Project settings → Service accounts → Generate new private key, saved as
`.cache/firebase-admin.json`. That path is gitignored — never commit it.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run import <drive-url>` | Crawl a Drive folder, download audio, extract images and text |
| `npm run transcribe <day>` | Transcribe every audio clip with whisper.cpp |
| `npm run voice-vocab -- day-10` | Generate neural US/UK vocabulary MP3s (one lesson, or omit for all) |
| `npm run validate [day]` | Check content files for structural errors and unreviewed fields |
| `npm run test:merge` | Check the progress merge rules in `features/progress/merge.js` |
| `npm run push-content [day]` | Upload `content/<day>/*.json` to Firestore (`--dry` to preview) |

`npm run validate` is the important one. It catches duplicate ids, asset paths pointing at
files that do not exist, `tokens`/`key` arrays of different lengths, and answer keys that
contradict the `hasKey` flag. It also counts how many fields are still machine-generated
and therefore unverified.

### Vocabulary audio

Vocabulary uses static Microsoft Edge neural TTS recordings: Aria (US) and Sonia
(UK), generated at a slightly slower speaking rate. Set up the generator once:

```bash
python3 -m venv .cache/voice-env
.cache/voice-env/bin/pip install -r scripts/voice/requirements.txt
npm run voice-vocab -- day-10
```

Files are written to `public/assets/<day>/voice-neural/`, then go to the CDN with `npm run push-assets`; content records the provider,
voice names and rate. Generation is cached, resumable, and updates lesson metadata
only after all recordings for that lesson succeed. Use `--force` to regenerate.
The website plays these files directly; it does not call a TTS service at runtime.
When cloud vocabulary still points to older recordings, the lesson loader prefers
bundled neural audio only if the word ID and text both match.

The older macOS generator remains available with `npm run voice-vocab -- --macos day-10`.
For offline fallback, it uses Samantha (US) and Daniel (UK).

## Project structure

Two axes, and they are not the same axis. **Atomic Design organises the UI**; **feature modules
organise the application logic.** One file per component — no barrel files, so an import line
says exactly what it depends on.

```
app/                    routes only — five lines each: resolve params, render a screen
shared/                 REUSABLE — knows nothing about TOEIC, never fetches
  ui/atoms/             Button, Badge, Card, Progress, Input, Notice …
  ui/molecules/         NavCard, StepList, PageHeader, CountBadge, Speak, AudioPlayer
  ui/organisms/         TopBar
  lib/                  pure functions: shuffle.js, text.js
features/               DOMAIN — state, data access, and the UI tied to them
  auth/                 AuthProvider (useAuth), AccountBar, authErrors
  lesson/               schema, bundled, api, stats, crumbs, DayProvider (useDay),
                        useDayList, DayGate, HomeScreen, DayRow, DayOverviewScreen
  progress/             merge, localStore, accountMerge, useProgress, summarize
  vocabulary/           filters, Flashcard, CardsScreen, VocabRow, VocabTableScreen,
                        CopyUnknown
  game/                 buildRound, GameScreen, QuestionCard, GameResult
  listening/            rules, transcript, ListenIndexScreen, ListenSetScreen,
                        DictationPanel, ClassNotesPanel, ChoicePanel, RevealAnswer,
                        TranscriptBox
  translation/          marks, TokenRow, GrammarExerciseScreen
  pictures/             grade, PicturesScreen
  theory/               TheoryBlock, TheoryScreen
lib/
  firebase.js           infrastructure: client init, anonymous + Google auth
content/<day>/*.json    lesson content (gitignored; pushed to Firestore, never bundled)
public/assets/<day>/    media staging before push-assets (gitignored; served from Hugging Face)
scripts/                import, transcribe, validate, push
styles/                 tokens → base → components
.claude/skills/         importing a lesson, and reviewing a diff against this layout
```

Each feature keeps its rules in a module with no React in it — `rules.js`, `marks.js`,
`grade.js`, `filters.js`, `buildRound.js`. Those are the parts worth reading on their own,
and the parts a test can reach without a renderer.

The boundary worth keeping is the one between the two axes. A component under `shared/`
that needs `useProgress`, `useAuth`, or the shape of a vocabulary item is in the wrong place —
it belongs to a feature. `AccountBar` and `CopyUnknown` are exactly that case, which is why
they sit in `features/` and not in `organisms/`. Inside `shared/ui`, the levels are the usual
atomic ones: an atom is composed of nothing, a molecule of atoms, an organism stands alone
on a page.

Screens follow the same rule. A screen reads progress and knows what a listening set is, so it
lives with its feature; `app/` only resolves the route params and renders it. That keeps every
route file the same five lines, and puts each screen next to the rules it depends on.

The `arch-review` skill checks a diff against these rules — six greps for the mechanical part
(no upward imports, no barrels, no data access in `app/`), and the placement questions for the
part greps cannot answer. Run it before committing a new component or hook.

## Data model

One folder per lesson, one JSON file per content type. Every file has the same envelope:

```json
{
  "collection": "vocabulary",
  "day": "day-1",
  "title": "Từ vựng",
  "schemaVersion": 1,
  "items": []
}
```

The loader verifies `schemaVersion` and that `day` matches the folder name, so a file copied
from the wrong lesson fails loudly instead of rendering the wrong content.

Every item carries an `id` and a `source`:

| `source` | Meaning | Needs review |
| --- | --- | --- |
| `pdf` | Verbatim from the lesson PDF | No |
| `drive` | From another file in the Drive folder, e.g. an answer key | No |
| `ai` | Filled in because the material left it blank | **Yes** |
| `whisper` | Machine transcription of audio | **Yes** |

`source` can be per field: `{ "word": "pdf", "ipa": "pdf", "meaningVi": "ai" }`. This is how
you tell, months later, which parts of the data you can trust.

Ids are stable and never reused — progress is keyed on them. `d1-v06` is vocabulary word 6
of day 1; `d1-hw1-03` is question 3 of homework 1.

In Firestore:

```
meta/days                          { days: ["day-1"] }
days/<slug>                        lesson metadata
days/<slug>/collections/<name>     one document per content file
progress/<uid>/days/<slug>         per-user progress
```

One progress document per day, one map per activity: `vocab`, `star`, `listen`, `trans`,
`picture`, `dictation`, all keyed by item id. `star` is deliberately separate from `vocab`
rather than a third status value — a word marked `known` disappears from the flashcard deck,
but "I remember the meaning and still misread the spelling" is a different problem, and the
vocabulary table filters on it independently of whether the word is known.

Two Firestore constraints shaped the schema: documents are capped at 1 MB (content files are
far below that), and **arrays cannot be nested**, which is why paired data is stored as
`[{ left, right }]` rather than `[[left, right]]`.

## Design system

Tokens are layered. Primitives hold raw values and are never used directly; semantic
aliases carry meaning and are the only thing components read. Swapping a theme means editing
the alias table, not the components.

- Spacing follows a 4/8 grid, widening at the top of the scale
- Type sizes are a fixed, hand-picked set rather than a computed ratio
- Exactly three font weights
- Emphasis comes from de-emphasising secondary elements, not from bolding primary ones
- One primary button per screen
- Visible `:focus-visible` rings, 40px minimum touch targets, `prefers-reduced-motion` honoured

## Deploying

The app is a standard Next.js project and deploys to Vercel with no extra configuration.
Add the six `NEXT_PUBLIC_FIREBASE_*` variables in the Vercel project settings.

A push does **not** deploy by default. To deploy, put `[deploy]` anywhere in the commit
message (`vercel.json` `ignoreCommand` skips every build whose message lacks it). The Git
integration must be connected on the Vercel project for this to work.

Firestore rules live in `firestore.rules`. Content is world-readable and not writable from
the browser — only the Admin SDK used by `push-content` can write it. Progress is readable
and writable only by the user who owns it.

Content is read only from Firestore and is not part of the repo or the app bundle, so
adding or editing a lesson needs `push-content`, not a redeploy. Back up `content/` yourself:
it is no longer in git.

## Known gaps

Run `npm run validate` for the current list. As of the last import:

- Vietnamese meanings for all 46 words are AI-generated and unverified
- Picture-vocabulary exercises have no answers yet
- Two listening sets have no official answer key — the material does not include one, and
  the app says so rather than pretending to grade them
- Transcripts come from whisper and contain occasional errors; the UI labels them as such

## A note on the material

The lesson content belongs to its original author and this app exists for personal study.
Keep the repository private, and if you deploy it, enable access protection rather than
leaving it publicly indexed.
