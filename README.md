# Mood Tracker: an AI-powered wellbeing journal

A React + Vite web app (installable as a PWA) for tracking mood, sleep, water, exercise, meals and medication, with
on-device machine learning and a set of Gemini-powered AI features. Built for UCR CS205 (Artificial Intelligence), Fall 2026.

English, Hindi and Gujarati. Light and dark mode. Accessible (text size, high contrast, reduced motion).

## Screenshots

| Dashboard | Smart Capture (Ctrl+K) | Mood forecast |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Smart Capture](docs/screenshots/capture.png) | ![Forecast](docs/screenshots/forecast.png) |

| Evaluation lab | AI Coach | Experiments |
| --- | --- | --- |
| ![Evaluation lab](docs/screenshots/eval-lab.png) | ![AI Coach](docs/screenshots/coach.png) | ![Experiments](docs/screenshots/experiments.png) |

## What makes it an AI project

| Feature | Technique | Runs |
| --- | --- | --- |
| Mood forecast and what-if sliders | Ridge regression, standardised features, lambda picked by leave-one-out cross-validation | On device |
| Model evaluation lab | Walk-forward backtest, three naive baselines, 80% prediction intervals with measured coverage, calibration, permutation feature importance | On device |
| AI Coach | LLM agent with tool use (JSON actions): reads data, runs the forecast, proposes changes the user confirms | Gemini + device tools |
| Adaptive nudges | Contextual bandit (Thompson sampling, Beta beliefs per mood context) | On device |
| Experiments | Randomised 14-day N-of-1 trials, Welch confidence interval, permutation test | On device |
| Smart Capture | LLM information extraction to a validated JSON draft the user reviews | Gemini |
| Insights, weekly report, ask-your-data, note themes, journal prompts | Prompted LLM generation over privacy-limited summaries | Gemini |
| Mood drivers, rhythm, correlations | Descriptive statistics | On device |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (React + Vite PWA)"]
    UI["Views: Dashboard, Journal, Analytics, Settings"]
    CTX["HealthDataContext\n(single source of truth)"]
    ML["On-device ML\nforecast, eval lab, bandit, experiments"]
    UI --> CTX
    CTX --> ML
    CTX --> LS[("localStorage")]
    CTX --> FILE[("Optional JSON file")]
  end
  CTX -- "CloudSync" --> FS[("Firebase Firestore")]
  UI -- "callApi + ID token" --> API
  subgraph Vercel["Vercel serverless /api"]
    API["capture, insights, chat, notes, report, prompt, coach"]
    API --> V["verify Firebase ID token\nrate limit, validate input"]
  end
  V --> G["Gemini API"]
  UI --> AUTH["Firebase Auth"]
```

### How an AI request is protected

```mermaid
sequenceDiagram
  participant U as User
  participant C as Client (callApi)
  participant S as /api function
  participant F as Firebase Auth
  participant G as Gemini
  U->>C: action (e.g. Generate insights)
  C->>C: local-only mode? stop
  C->>S: summary + Firebase ID token
  S->>F: verify token
  S->>S: rate limit, size and shape checks
  S->>G: system prompt + data
  G-->>S: reply
  S->>S: parse and sanitise (JSON features)
  S-->>C: validated result
```

### AI Coach: agent loop

The tools run on the device. The server only declares them, validates every message and relays the model's next step.

```mermaid
sequenceDiagram
  participant U as User
  participant A as AgentCoach (browser)
  participant S as /api/coach
  participant G as Gemini
  U->>A: "Plan tomorrow"
  loop up to 5 steps
    A->>S: conversation so far
    S->>G: messages + tool declarations
    G-->>S: functionCall or final text
    S-->>A: model turn (validated)
    A->>A: run tool locally (overview, forecast, what-if, goals)
    A->>A: append tool result
  end
  A-->>U: answer + confirmation cards
  U->>A: Apply (only then goals or logs change)
```

### Mood model pipeline

```mermaid
flowchart LR
  E["Daily entries"] --> D["Daily dataset\nyesterday's mood, sleep, exercise,\nwater, calories, weekend"]
  D --> I["Impute missing with column mean"]
  I --> R["Ridge regression\nlambda by leave-one-out CV"]
  R --> P["Tomorrow's forecast"]
  D --> W["Walk-forward backtest\ntrain on past, predict next day"]
  W --> M["MAE vs baselines\n80% interval coverage\ncalibration\npermutation importance"]
```

## Privacy

* The forecast, evaluation lab, nudges and experiments never leave the device.
* Cloud AI requests contain daily numbers and activity-tag ids, never journal notes, except Note themes (explicit consent
  each time) and Smart Capture (the sentence you type).
* **Local-only mode** (Settings, Privacy and AI transparency) blocks every cloud AI request.
* The AI Coach can only *propose* changes. Nothing is changed until the user taps Apply.
* Not a medical tool. See the in-app transparency panel.

## Try it in two minutes (Judge mode)

1. Sign in, open **Settings** and tap **Load 90-day demo profile** (tagged, removable, never mixed into real days).
2. Press **Ctrl+K**, type a sentence about your day, review the draft, save.
3. **Analytics**: drag the what-if sliders, open the Model card, then run the **Model evaluation lab**.
4. Ask the **AI Coach** to plan tomorrow and open its tool calls.
5. Give the **Adaptive nudge** a thumbs up or down and open "Why this suggestion?".
6. Start an **Experiment** and read the interim result.

## Run locally

```bash
npm install
cp .env.example .env     # fill in the values below
npm run dev              # web app
vercel dev               # also serves /api for the AI features
```

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | client | Firebase Auth and Firestore |
| `GEMINI_API_KEY` | server only | Gemini access |
| `GEMINI_MODEL`, `GEMINI_THINKING_LEVEL` | server, optional | Model selection |
| `FIREBASE_API_KEY` | server, optional | Token verification (falls back to the VITE key) |
| `VITE_API_BASE` | client, native builds | Full Vercel URL for the Capacitor app |

Deploy: push to GitHub and import the repo in Vercel; add the variables above.

## Project structure

```
api/                 Vercel functions (one per AI feature) and _lib/gemini.js
src/components/      Screens and cards
src/modules/         Trackers (mood, sleep, water, exercise, meals, medication)
src/context/         HealthDataContext
src/utils/           Models, statistics, storage, helpers
src/i18n/            English, Hindi, Gujarati
docs/screenshots/    Images used in this README
AI_USAGE.md          How AI was used to build this project
```

## Limitations

* The model learns from one person's recent days, so early forecasts are weak. The evaluation lab reports this honestly.
* Experiments use 14 days and one participant: they hint, they do not prove.
* Gemini output can be wrong. Prompts forbid diagnosis and medical advice and route crisis language to real help.
