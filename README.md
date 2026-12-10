<div align="center">

<img src="public/icons/icon-512.png" alt="Mood Tracker logo" width="120" />

# Mood Tracking App

**A private, AI-powered wellbeing journal.**<br/>
Log your day in one sentence. Get a mood forecast that is *honestly* evaluated. Ask an AI coach that reads your data with tools, and never changes anything without your tap.

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Gemini](https://img.shields.io/badge/Gemini-AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)
[![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](#-install-it-like-an-app)

**English · हिन्दी · ગુજરાતી**  |  Light & dark  |  Works offline  |  Accessible

[**Live demo**][(https://cs-205-artificial-intelligence-proj.vercel.app/) · [Report a bug](https://github.com/snehshah-tech-2004/CS205---Artificial-Intelligence-Project/issues) · UCR CS205, Fall 2026

<br/>

<img src="docs/screenshots/dashboard.png" alt="Dashboard" width="92%" />

</div>

---

## Contents

[Highlights](#-highlights) · [From the original app to now](#-from-the-original-app-to-now) · [Screenshots](#-screenshots) · [The AI, explained](#-the-ai-explained) · [Architecture](#-architecture) · [Privacy](#-privacy-by-design) · [Try it in 2 minutes](#-try-it-in-2-minutes) · [Run locally](#-run-locally) · [Install it like an app](#-install-it-like-an-app) · [Project structure](#-project-structure) · [Limitations](#-honest-limitations)

---

## ✨ Highlights

| | |
|---|---|
| ⚡ **Log your day in one sentence** | Press <kbd>Ctrl</kbd>+<kbd>K</kbd>, type *"slept 7h, 5k run, felt great after lunch with friends"*. Gemini turns it into a draft you review and edit before anything is saved. |
| 🔮 **A forecast that tells the truth** | Tomorrow's mood predicted on your device, with what-if sliders. The **Evaluation lab** backtests it against naive guesses and says so when it does *not* beat them. |
| 🧭 **An agent, not a chatbot** | The AI Coach calls tools to read your data, runs the forecast, and *proposes* changes. Nothing changes until you tap **Apply**. |
| 🎯 **Nudges that learn you** | A contextual bandit (Thompson sampling) learns which small activities actually help *you*, and shows why it picked today's. |
| 🔬 **Experiments on yourself** | 14-day randomised N-of-1 trials with confidence intervals and a permutation test. Hints, not hype. |
| 🛡️ **Privacy you can switch on** | **Local-only mode** blocks every cloud AI request. A transparency panel lists exactly what leaves your device. |
| 🎮 **Makes the habit stick** | Daily quests, XP and levels, a mascot that reacts to your mood, streaks, achievements and confetti. |
| 🌍 **For everyone** | English, Hindi and Gujarati; text size, high contrast and reduced motion; installable on desktop, iPhone and Android. |

---

## 🚀 From the original app to now

| | **Starting point** | **Now** |
|---|---|---|
| **Logging** | Forms for mood, sleep, water, exercise, meals and medication | Same trackers, plus **one-sentence Smart Capture**, voice notes, tags and AI journaling prompts |
| **Insight** | Basic charts | Mood drivers, heatmap, correlations, rhythm, weekly report image, note themes, **forecast + evaluation lab** |
| **AI** | None | **Smart Capture, insights, ask-your-data, AI Coach (agent), adaptive nudges, experiments**, all with guardrails |
| **Data** | Browser storage and JSON file | **Firebase sign-in, cloud sync, offline PWA,** AES-GCM encrypted backup, printable monthly report |
| **Motivation** | – | Quests, XP, levels, mascot, streaks, achievements |
| **Reach** | English, desktop | **3 languages,** accessibility settings, installable on desktop and phones |
| **Trust** | – | Local-only mode, privacy panel, rate limiting, input validation, "not medical advice" throughout |

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/capture.png" alt="Smart Capture" /><br/><sub><b>Smart Capture</b>: one sentence in, a reviewable draft out</sub></td>
    <td width="50%"><img src="docs/screenshots/forecast.png" alt="Mood forecast" /><br/><sub><b>Mood forecast</b>: what-if sliders and the model card</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/eval-lab.png" alt="Evaluation lab" /><br/><sub><b>Evaluation lab</b>: walk-forward backtest vs naive baselines</sub></td>
    <td width="50%"><img src="docs/screenshots/coach.png" alt="AI Coach" /><br/><sub><b>AI Coach</b>: visible tool calls, then an answer</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/nudge.png" alt="Adaptive nudge" /><br/><sub><b>Adaptive nudge</b>: "Why this suggestion?"</sub></td>
    <td width="50%"><img src="docs/screenshots/experiments.png" alt="Experiments" /><br/><sub><b>Experiments</b>: 14-day self-trials with error bars</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/journal.png" alt="Journal" /><br/><sub><b>Journal</b>: calendar, search and day detail</sub></td>
    <td width="50%"><img src="docs/screenshots/privacy.png" alt="Privacy panel" /><br/><sub><b>Privacy panel</b> with Local-only mode</sub></td>
  </tr>
</table>

<div align="center">
  <img src="docs/screenshots/mobile.png" alt="On a phone" width="28%" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/dark.png" alt="Dark mode" width="62%" />
  <br/><sub>On a phone, and in dark mode</sub>
</div>

---

## 🧠 The AI, explained

| Feature | Technique | Runs |
|---|---|---|
| **Mood forecast** and what-if sliders | Ridge regression on standardised features, λ chosen by leave-one-out cross-validation | 🟢 On device |
| **Evaluation lab** | Walk-forward backtest, 3 naive baselines, 80% prediction intervals with measured coverage, calibration, permutation importance | 🟢 On device |
| **Adaptive nudges** | Contextual bandit: Thompson sampling with a Beta belief per (mood context, activity) | 🟢 On device |
| **Experiments** | Randomised 14-day N-of-1 trials, Welch 95% CI, permutation test, intention-to-treat | 🟢 On device |
| **AI Coach** | LLM agent with tool use (one JSON action per step). Read-only tools run on the device; changes are only *proposed* | 🔵 Gemini + device tools |
| **Smart Capture** | LLM information extraction into validated JSON that the user reviews | 🔵 Gemini |
| **Insights, weekly report, ask-your-data, note themes, journaling prompts** | Prompted generation over privacy-limited summaries | 🔵 Gemini |

> **Why the evaluation lab matters.** Many apps show a forecast and stop. This one tests it the way it would really be used (train on the past, predict the next day), compares it with "predict yesterday", "7-day average" and "overall average", and reports the result even when it is unflattering.

---

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser · React + Vite PWA"]
    UI["Dashboard · Journal<br/>Analytics · Settings"]
    CTX["HealthDataContext<br/>single source of truth"]
    ML["On-device ML<br/>forecast · eval lab<br/>bandit · experiments"]
    UI --> CTX
    CTX --> ML
    CTX --> LS[("localStorage")]
  end
  CTX -- "CloudSync" --> FS[("Firestore")]
  UI --> AUTH["Firebase Auth"]
  UI -- "callApi + ID token" --> API
  subgraph Vercel["Vercel serverless /api"]
    API["capture · insights · chat<br/>notes · report · prompt · coach"]
    API --> V["verify token<br/>rate limit · validate"]
  end
  V --> G["Gemini API"]
```

<details>
<summary><b>How an AI request is protected</b></summary>

```mermaid
sequenceDiagram
  participant U as User
  participant C as Client (callApi)
  participant S as /api function
  participant F as Firebase Auth
  participant G as Gemini
  U->>C: action (e.g. Generate insights)
  C->>C: Local-only mode on? stop here
  C->>S: summary + Firebase ID token
  S->>F: verify token
  S->>S: rate limit, size and shape checks
  S->>G: system prompt + data
  G-->>S: reply
  S->>S: parse and sanitise
  S-->>C: validated result
```
</details>

<details>
<summary><b>AI Coach: the agent loop</b></summary>

Tools run **on your device**. The server only relays the model's next step and validates everything.

```mermaid
sequenceDiagram
  participant U as User
  participant A as AgentCoach (browser)
  participant S as /api/coach
  participant G as Gemini
  U->>A: "Plan tomorrow"
  loop up to 6 steps
    A->>S: transcript so far
    S->>G: transcript + tool list
    G-->>S: one JSON action
    S-->>A: tool call or final answer
    A->>A: run the tool locally
    A->>A: add the result to the transcript
  end
  A-->>U: answer + confirmation cards
  U->>A: Apply (only then does anything change)
```
</details>

<details>
<summary><b>Mood model pipeline</b></summary>

```mermaid
flowchart LR
  E["Daily entries"] --> D["Daily dataset<br/>yesterday's mood, sleep, exercise,<br/>water, calories, weekend"]
  D --> I["Impute missing<br/>with column mean"]
  I --> R["Ridge regression<br/>λ by leave-one-out CV"]
  R --> P["Tomorrow's forecast"]
  D --> W["Walk-forward backtest<br/>train on past, predict next day"]
  W --> M["Error vs baselines<br/>80% interval coverage<br/>calibration<br/>permutation importance"]
```
</details>

---

## 🛡️ Privacy by design

- 🟢 The forecast, evaluation lab, nudges and experiments **never leave your device**.
- 🔵 Cloud AI requests contain **daily numbers and tag ids, never your journal notes**. The two exceptions are explicit: *Note themes* (asks for consent every time) and *Smart Capture* (the one sentence you type).
- 🔒 **Local-only mode** (Settings → Privacy and AI transparency) blocks every cloud AI request.
- ✅ The AI Coach can only *propose*. Goals and logs change only when you tap **Apply**.
- 🔐 Optional **AES-GCM encrypted backups** (PBKDF2, 600,000 iterations).
- ⚠️ Not a medical tool. No diagnosis, no medication advice, and crisis language is routed to real help.

---

## 🎓 Try it in 2 minutes

1. Sign in, open **Settings**, tap **Load 90-day demo profile** (tagged and removable, never mixed into your real days).
2. Press <kbd>Ctrl</kbd>+<kbd>K</kbd>, type a sentence about your day, review the draft, save.
3. **Analytics** → drag the what-if sliders → open the **Model card** → run the **Evaluation lab**.
4. Ask the **AI Coach** to plan tomorrow and open its tool calls.
5. Give the **Adaptive nudge** a thumbs up or down, then open *Why this suggestion?*
6. Start an **Experiment** and read the interim result.

---

## 💻 Run locally

```bash
git clone https://github.com/snehshah-tech-2004/CS205---Artificial-Intelligence-Project.git
cd CS205---Artificial-Intelligence-Project
npm install
cp .env.example .env      # fill in the values below
npm run dev               # web app on http://localhost:5173
vercel dev                # same, and also serves /api for the AI features
```

| Variable | Where | Purpose |
|---|---|---|
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | client | Firebase Auth and Firestore |
| `GEMINI_API_KEY` | server only | Gemini access |
| `GEMINI_MODEL`, `GEMINI_THINKING_LEVEL` | server, optional | Model selection |
| `FIREBASE_API_KEY` | server, optional | Token verification (falls back to the `VITE_` key) |
| `VITE_API_BASE` | client, native builds | Full Vercel URL for a Capacitor app |

**Deploy:** push to GitHub, import the repo in Vercel, add the variables above.

---

## 📲 Install it like an app

| Device | How |
|---|---|
| **Desktop (Chrome / Edge)** | Open the site → install icon in the address bar |
| **iPhone** | Safari → Share → **Add to Home Screen** |
| **Android** | Chrome → ⋮ → **Install app** |

Works offline thanks to a service worker; your data syncs when you are back online.

---

## 🗂️ Project structure

```
api/                  Vercel functions, one per AI feature, plus _lib/gemini.js
src/components/       Screens and cards (Analytics, Journal, AI Coach, Evaluation lab…)
src/modules/          Trackers: mood, sleep, water, exercise, meals, medication
src/context/          HealthDataContext, the single source of truth
src/utils/            ML models, statistics, storage, helpers
src/i18n/             English, Hindi, Gujarati
public/               Icons and PWA assets
docs/screenshots/     Images used in this README
AI_USAGE.md           How AI was used to build this project
```

---

## ⚖️ Honest limitations

- The model learns from **one person's recent days**, so early forecasts are weak. The evaluation lab shows exactly how weak.
- Experiments use 14 days and one participant: they are hints, not proof of cause.
- Gemini output can be wrong or biased; prompts forbid diagnosis and medical advice.
- The newest cards (Evaluation lab, AI Coach, nudges, experiments, privacy, Judge mode) are English only for now.
- A native iOS build needs a Mac with Xcode; on iPhone, use **Add to Home Screen**.

---

<div align="center">

Built by **Sneh Shah** for **UCR CS205: Artificial Intelligence** (Fall 2026)<br/>
See [`AI_USAGE.md`](AI_USAGE.md) for exactly how AI tools were used to build it.

*Made to be useful, honest and private.* 🌸

</div>
