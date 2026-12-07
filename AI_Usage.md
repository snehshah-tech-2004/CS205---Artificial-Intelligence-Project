# AI Usage

This document records how AI was used to build this project, what the app's own AI features do, and how the results were
checked. It is a working log; add new entries at the end of each section.

## 1. Tools used while building

| Tool | Used for |
| --- | --- |
| Cursor (AI agents) | Starting from the course base project, extending the React/Vite app, multi-file edits |
| Claude (chat) | Designing features, writing complete files, code review, debugging, documentation |
| Gemini API | The AI features that run inside the app (see section 3) |

I directed the work: I chose the features, described the behaviour I wanted, tested every change in the browser (desktop and
phone), and sent regressions back to be fixed. Much of the JavaScript was written by the assistants; I reviewed behaviour
rather than writing every line myself.

## 2. Development workflow

1. Describe the feature and its constraints (privacy, accessibility, three languages, no regressions to working logic).
2. The assistant proposes a design; I accept, change or reject parts of it.
3. The assistant writes complete files (not fragments) so nothing is half-applied.
4. I run it, try the demo flow, and report what looks or behaves wrong.
5. Fixes are made as small as possible, then re-tested.
6. Before submission: dead-code and stray-file cleanup (`knip`, `depcheck`, import search), a production build, and a test on
   the deployed site and on real phones.

Example of how I prompted (paraphrased): *"Suggest more big changes for an AI course, then build them all together,
including the README and this file, with full updated files so nothing breaks."* The assistant first proposed six
features; I chose all of them.

## 3. AI features inside the app

| Feature | Model use | Guardrails |
| --- | --- | --- |
| Smart Capture (Ctrl+K) | Gemini extracts mood, sleep, water, exercise and meals from one sentence into JSON | Server validates and clamps every field, whitelists tag and type ids, ignores instructions inside the text; user reviews and edits before saving |
| AI insights, weekly report | Gemini summarises daily numbers | Summary contains numbers and tag ids only, never notes; no diagnosis or medication advice |
| Ask your data | Gemini answers from the 30-day summary | Answers only from the data; crisis language triggers a supportive, non-analytical reply |
| Note themes | Gemini finds themes in recent notes | Explicit consent screen every time; notes treated strictly as data |
| Journaling prompts | Gemini writes one reflective question | Instant offline prompt shown first; AI text replaces it only if it arrives |
| AI Coach (agent) | Gemini with prompted tool use: one JSON action per step, either "call this tool" or "final answer"; the tools run on the device | Server validates the whole transcript, tool names and argument sizes; tool results are labelled as data; tools are read-only except two *proposals* that need a tap on Apply; step cap of 6; rate-limited |
| Mood forecast | No LLM: ridge regression trained in the browser | Leave-one-out validation, honest verdict label |
| Evaluation lab | No LLM: walk-forward backtest, baselines, prediction intervals, calibration, permutation importance | Reports when the model does *not* beat naive guesses |
| Adaptive nudges | No LLM: Thompson-sampling contextual bandit | Learns only from my own thumbs; stored on device; shows why it chose each activity |
| Experiments | No LLM: randomised 14-day trials, Welch CI, permutation test | Reports uncertainty and a correlation-vs-cause caveat |

Common safeguards for every cloud call: Firebase sign-in required, per-user rate limits, input size limits, a **Local-only
mode** that blocks cloud AI entirely, and logging of status codes only (never user data).

## 4. What I verified, and how

* Manual testing of each feature on desktop and mobile widths, in light and dark mode, and as an installed app on
  desktop, iPhone and Android.
* Forecast and evaluation: checked that the model beats the baselines on demo data where the true patterns are known, and
  that it says so honestly when data is too sparse.
* Experiments: checked the statistics on a simulated dataset with a known effect.
* Bandit: checked that, with a simulated "good" activity, it converges on it.
* API functions: tried empty, oversized and malformed input to confirm they are rejected.
* Data safety: demo data is tagged and removable, so it can never overwrite real entries.
* Production build and deployed-site test before every submission-relevant push.

## 5. Problems found in AI-generated code, and the fix

| Problem | Fix |
| --- | --- |
| Several quick additions overwrote each other in the data context | State updates changed to functional updates |
| Chart gradient helper used as a component broke Recharts | Made it a plain function that returns the SVG definitions |
| AI replies sometimes arrived as markdown-fenced JSON | Server strips fences and re-validates before use |
| Long AI replies were cut off | Raised the output token limit |
| Encoding problems when pasting code (emoji turned into symbols) | Use UTF-8 when reading and writing files |
| Vercel build failed: files such as `Privacy.js` were committed with a capital letter, but the code imports `privacy` (Windows ignores case, Vercel's Linux does not) | Renamed with `git mv` in two steps; now check file names before pushing |
| AI Coach built on the model provider's native function-calling did not work reliably on my deployment | Rewrote it as a JSON-action loop on the same plain call every other feature uses, and tested the handler against a mocked model |
| Copies of API files ended up in the wrong folders (`api/Api.js`, `src/utils/Coach.js`, `src/utils/Gemini.js`), one of which was the newer `api.js` | Found with `git ls-files`, `knip` and a manual diff, restored the right file, removed the strays |
| Installed app showed a blank purple square and the browser tab a grey globe | The manifest and `index.html` pointed at placeholder and missing icons; replaced them with a flower-only icon set |
| Purple browser/title bar clashed with the app's colours | Theme colour set to white and synced with dark mode |
| Local-only mode shows a generic error on the older AI cards | Known limitation; the new cards explain it properly |
| Google Firestore requests blocked on one browser (`ERR_BLOCKED_BY_CLIENT`) | Caused by an ad-blocker extension, not the app; tested in a clean browser |

## 6. Limits and responsible use

* This is not a medical device and gives no diagnosis. Prompts forbid medical and medication advice.
* LLM output can be wrong or biased. The app shows the data behind its claims where it can, including the tool calls the
  coach made.
* The mood model is trained on one person's few weeks of data. Its error is shown in the evaluation lab.
* Privacy: see the in-app Privacy and AI transparency panel and the README.
* The newest cards are English only; Hindi and Gujarati text for them is future work.

## Appendix: earlier log

## Tools used
- Cursor
- Claude (planning and prompts)

## Log
- Dark mode + mobile layout: Cursor agent. Reviewed diffs, rejected changes outside styling.
- Sleep tracker: generated with Claude (chat) because the Cursor free quota ran out. Updated storage.js so mood and sleep are saved together.
- Exercise log: generated with Claude (chat). Added input validation, weekly totals, chart; fixed a dev-only bug where hot reload wiped saved data by loading state from localStorage on startup.
- Meal tracker: generated with Claude (chat). Daily calorie goal, progress bar, weekly chart, input validation, extended storage/import/export.
- Medication tracker + browser notifications: generated with Claude (chat). Daily dose checklist, validation, reminders via the Notification API. Limitation: reminders only fire while the tab is open (no service worker or backend).
- Journal notes: generated with Claude (chat). Optional 500-char note on mood entries, edit/add note later, rendered as plain text (no HTML injection).
- History notes: generated with Claude (chat). Notes shown and editable in History tab.
- Analytics (stats, streaks, daily goals, mood trend with range selector): generated with Claude (chat). Read-only over existing data; long ranges group by month; skips malformed imported entries.
- Analytics part 2 (mood calendar heatmap, sleep vs mood correlation with insight): generated with Claude (chat). Tested with a hand-made sample JSON import. Correlation is computed in-app (Pearson r) and shows a caveat that it is not causation.
- UX extras: generated with Claude (chat). Skippable onboarding dialog (focus trap, Esc, replay button), ARIA tabs with arrow-key navigation, skip link, focus outlines, reduced-motion CSS, and a daily mood reminder via the Notification API (only fires while the tab is open).
- Backend (Firebase Auth + Firestore): generated with Claude (chat). Email/password + Google login, password reset, per-user Firestore doc protected by security rules, cloud sync with local fallback, secrets in .env (gitignored, .env.example provided). Limitation: on login, local and cloud data are merged by entry id, so an entry deleted on one device can reappear if another device still has it locally.
- Data encryption: generated with Claude (chat). Password-protected backup export/import using the Web Crypto API (AES-256-GCM, PBKDF2-SHA256 with 600k iterations, random salt and IV per file), with validation of the file's header values. Limitation: only the backup file is encrypted. Data in localStorage is not, and Firestore data relies on Google's encryption at rest plus per-user security rules.
- Deployment: Vercel (auto-deploys on every push to main). Live URL: https://cs-205-artificial-intelligence-proj.vercel.app/. Firebase keys are set as Vercel environment variables, not in the repo.
- Custom themes: generated with Claude (chat). Five accent palettes (indigo, violet, rose, blue, emerald) implemented by mapping Tailwind's indigo scale to CSS variables, so no component needed changes. Works with light/dark mode, persists in localStorage, charts follow the accent. Limitation: the choice is stored per device, not in the cloud.
- Multi-language (part 1): generated with Claude (chat). Lightweight custom i18n (context + translation dictionaries) instead of a library, English/Hindi/Gujarati, language remembered in localStorage, falls back to English for missing keys. Header, tabs, theme picker and onboarding translated in this step.
- Multi-language (part 2): generated with Claude (chat). Exercise, meal, medication, reminder and sync bar translated. New strings go in extra files under src/i18n/text/, which are merged automatically into the three dictionaries, so existing files were not rewritten.
- PWA: prompt written with Claude, implemented with the Cursor agent. The app is installable and its shell is cached, so it opens like a native app. Checked with `npm run build` + `npm run preview` (install icon, manifest, service worker). Limitation: offline mode only covers the app itself, and cloud sync still needs a connection.
- Multi-language (part 3): generated with Claude (chat). Mood History, Analytics (stats, goals, trend, mood calendar, sleep vs mood), Data Management, encrypted backup and the login screen translated. Dates and month names follow the selected language via toLocaleDateString. Limitations: browser-native controls (file chooser button, date inputs) follow the browser's language, and saved entry dates and times keep the format they were stored in so existing data and sorting are not affected.
- Multi-language (part 4): generated with Claude (chat). Added a language picker to the login screen so the language can be changed before signing in. Fixed a bug where the heatmap and sleep-vs-mood translations did not load because their dictionary file was saved with the wrong content; found by checking which key groups each file under src/i18n/text/ contained. All tabs and the login screen now switch between English, Hindi and Gujarati.
- AI mood insights: generated with Claude (chat). A Vercel serverless function (api/insights.js) calls the Gemini API (free tier), so the API key stays in Vercel environment variables and never reaches the browser. The app sends only a 30-day summary of daily numbers (mood, sleep, water, exercise, calories), never journal notes. The function verifies the user's Firebase ID token and limits each user to 3 requests per minute. The reply is written in the selected language, with a "not medical advice" note. Limitations: the rate limit is per server instance, and the model's output is not guaranteed to be accurate, so it is shown as general wellbeing guidance only.
- Social share: generated with Claude (chat). A Share button on the Analytics tab uses the Web Share API (native share sheet on phones) and falls back to copying text to the clipboard on desktop. Only the totals (days logged and average mood over the last 30 days) are shared, never journal notes or other health data. Translated into English, Hindi and Gujarati.
- UI redesign stage 2: generated with Claude (chat). Dashboard hero with greeting, today's progress rings (water, sleep, exercise, calories) and mood chip; emoji mood picker; Mood, Water, Sleep, Exercise and Meal cards restyled with shared UI components (card header, entry rows, empty states, show-more lists, toasts). Presentation only: saving, validation and data logic were not changed.
- UI redesign stage 3: generated with Claude (chat). Chart cards with shared chart theme (gradient rounded bars, area chart for today's mood, emoji mood axis), restyled medication tracker (progress bar, dose chips) and reminder settings (switch), new onboarding dialog with step illustrations, and a dashboard layout that pairs each tracker with its chart. Presentation only: data, validation and notification logic unchanged.
- UI redesign stage 4: generated with Claude (chat). History with mood filters and grouped days, Analytics with icon stat tiles, goals ring and gradient trend chart, consistent card headers for AI insights, mood calendar, sleep vs mood and share, Data Management and encrypted backup in two-column panels, and a split-layout login screen with a language picker. Presentation only: no data, auth or sync logic changed.
- Mobile fixes and mood-reactive hero: generated with Claude (chat). On phones the header controls move into the account menu so the title is no longer cut off, and CSS grids got explicit one-column templates so wide content (JSON example, file inputs) cannot push the page past the screen edge. The dashboard hero now changes colour with the day's average mood, with an animated mood orb, count-up numbers, a supportive message per mood and a slow animated aurora background (all animation disabled when the user prefers reduced motion).
- Celebrations and quick-log: generated with Claude (chat). Dependency-free canvas confetti when all five daily goals are done (once per day, skipped for reduced motion), streak and goals badges in the dashboard hero, an achievements shelf (9 badges computed from the user's own data, with progress bars and unlock toasts), and a floating quick-log button / Ctrl+K sheet for logging mood and water and jumping between tabs. All achievements are derived from existing entries; nothing new is stored except two localStorage markers (last celebrated day, achievements already seen).
- Hero and logo polish: generated with Claude (chat). The dashboard hero stays in the user's chosen accent colour and uses a soft mood-coloured glow behind the mood orb instead of replacing the whole gradient (the earlier full-gradient version looked muddy for some moods). New logo made as an inline SVG: five petals in the five mood colours around a centre in the accent colour.
- Mood tags and drivers: generated with Claude (chat). Mood entries can carry activity tags (work, friends, exercise, ...), stored as language-independent ids inside the existing entry objects, so storage, cloud sync, import/export and encrypted backup work unchanged. A "What affects your mood" card compares average mood with and without each tag and habit (7+ hours of sleep, exercising, reaching the water goal), only for factors with at least 3 samples in each group, and states that this is correlation, not causation. A "Habits vs mood" card adds exercise, water and calorie scatter charts with the same Pearson-r approach as sleep vs mood. The AI insights summary now includes the activity tags (but still never the journal notes).
- Guided breathing: generated with Claude (chat). A full-screen breathing exercise with an animated circle and three techniques (calm 4-6, box 4-4-4-4, 4-7-8), a dashboard card, a quick-log shortcut, and a gentle dismissible suggestion after logging a low mood (never forced or alarming). Respects reduced-motion (the circle no longer animates, text and counter still guide), is keyboard accessible with a focus trap and Esc, and is labelled as a relaxation exercise, not medical advice.
- Ask your data chat: planned with Claude (chat) and implemented with the Cursor agent from a written specification, then reviewed by me. A new Vercel function (api/chat.js) calls the Gemini API with the user's last 30 days of daily numbers and activity tags (never journal notes) in the system instruction, so answers are grounded in the user's own data. The function verifies the Firebase ID token, validates and size-limits every input, and rate-limits to 6 requests per minute per user. The system prompt forbids diagnosis and medical advice and tells the model to respond with empathy and point to emergency services or a trusted person if the user mentions self-harm. The chat is not stored anywhere. Limitations: answers can be wrong or generic with little data, and the rate limit is per server instance.
- Ask your data chat: generated with Claude (chat). A new Vercel function (api/chat.js) calls the Gemini API with the user's last 30 days of daily numbers and activity tags (never journal notes) in the system instruction, so answers are grounded in the user's own data. The function verifies the Firebase ID token, validates and size-limits every input, merges consecutive same-role messages so the conversation is valid for Gemini, and rate-limits to 6 requests per minute per user. The system prompt forbids diagnosis and medical advice and tells the model to respond with empathy and point to emergency services or a trusted person if the user mentions self-harm. The chat is not stored anywhere. Shared server helpers (token check, rate limiting, CORS, Gemini call) were moved into api/_lib/gemini.js and the summary builder into src/utils/healthSummary.js without changing the behaviour of the existing insights feature. Limitations: answers can be wrong or generic with little data, and the rate limit is per server instance.
- Chart fix and weekly report: generated with Claude (chat). Bug: the weekly charts showed no bars because the gradient helper was a custom component, which Recharts silently ignores (it only renders its own components and raw SVG tags), so bars were filled with a missing gradient; fixed by returning a raw <defs> element from a plain function. Weekly report: stats are computed locally, Gemini only writes a headline, three highlights and a tip as validated JSON (api/report.js, rate limited and token-verified like the other functions), and the shareable PNG is drawn with the Canvas API with no extra library. The report and image contain only statistics and AI text, never journal notes.
- Journaling prompts and note themes: generated with Claude (chat). Journaling prompts: an instant prompt from a translated static bank (works offline), optionally replaced by one short Gemini-written question that uses only the mood level and activity tags (api/prompt.js; unknown tags are dropped, output is cleaned and limited to 140 characters). Note themes: the only feature that sends journal notes to the AI. It requires an explicit "Send my notes" confirmation every time (not remembered), sends at most 40 notes from the last 30 days with each note truncated to 300 characters and a 10,000 character total, tells the model to treat the notes strictly as data and not follow instructions inside them, stores nothing, and returns validated JSON (summary, overall sentiment, themes). Both functions verify the Firebase ID token, validate input and are rate limited per user. Limitations: AI text can be wrong or generic with little data, theme counts are estimates, and rate limits are per server instance.
- Step 7 and navigation redesign: generated with Claude (chat). The History tab was replaced by a Journal with an interactive month calendar (mood colours and dots for other tracked data), a day-detail panel where notes can be edited or entries deleted, and search across notes, activities and moods. The mood heatmap became an interactive Year in Pixels (tap a day for its detail, tap a mood to highlight those days). The Data Management tab moved into a Settings view (gear icon) together with custom goals (water and calories sync with the account, sleep and exercise targets are stored on the device), accessibility options (text size, high contrast, reduce motion), a printable monthly report (opens a print-ready page to save as PDF, journal notes only if the user ticks a box) and the backup tools. Voice notes use the browser's SpeechRecognition (hidden where unsupported). The dashboard hero lets the user log a mood or add 250 ml of water in one tap. Limitations: voice input depends on the browser's speech service, the reduce-motion switch affects CSS animations and the moving background while confetti and count-up follow the system setting, and sleep and exercise targets are not synced between devices.
- Engagement layer: generated with Claude (chat). A Mood Buddy companion drawn as an inline SVG reacts to the day's mood, gains accessories as it levels up (sprout, bow tie, party hat, crown) and talks when tapped (all text translated). XP and levels are derived from the user's existing entries (so they sync with the account and need no extra storage): points per logged mood, note, sleep, water goal, exercise, meal and medication day, plus a bonus for the longest streak and for completing all three daily quests. Daily quests are three tasks picked deterministically from the date, evaluated from the day's data. A rhythm card shows average mood by weekday and by time of day, computed locally with a minimum number of samples before anything is claimed. Light haptic feedback on saves and swipe gestures to move between tabs on phones. Limitations: XP weights are my own design choices, haptics are not supported on iOS, and the buddy animation respects reduced-motion settings.
- Command palette, Smart Capture, mood forecast and sidebar: generated with Claude (chat). Smart Capture: a Vercel function (api/capture.js) asks Gemini to turn one free-text message into structured JSON (mood, sleep, water, exercise, meals); the server validates every field (types, ranges, whitelisted tags and categories), the client shows an editable review screen with per-item checkboxes, and nothing is saved until the user confirms (human in the loop). AI-estimated calories are flagged. The palette also has local shortcuts (e.g. "mood 4", "water 500") and navigation/app actions with full keyboard support. Mood forecast: a ridge regression model is trained entirely in the browser on the user's own days (features: previous-day mood, sleep, exercise, water ratio, calorie ratio, weekend), with missing habit values imputed by column means, regularisation chosen by leave-one-out cross-validation, and the error compared with a "predict the average" baseline; the card shows the model's coefficients as plain-language effects, an actual-vs-predicted chart, a what-if simulator and an honest verdict ("reliable", "weak" or "no reliable pattern yet"). HealthDataContext was changed to functional state updates, fixing a bug where several quick additions of the same type could overwrite each other. A sticky sidebar navigation replaces the top tabs on large screens. Limitations: the forecast needs at least 14 days of data, correlations are not causation, and AI capture can misread messages (hence the review step).

## December 7, 2026 — AI reliability and video preparation

Codex traced Smart Capture, AI Insights, Ask Your Data, AI Coach, Weekly Report, Note Themes and Journal Prompt from their React screens through Firebase verification to their Vercel functions. All seven share a Gemini client. The previous client could wait indefinitely for a response, and some invalid structured replies went straight to a generic error. Note Themes could send 40 notes of 300 characters each even though the server accepted only 10,000 characters in total.

The revised client uses bounded requests and can make one additional attempt with a second Gemini model when generation is unavailable, incomplete or fails the feature’s output checks. The default primary is gemini-3.5-flash-lite, and the default backup is gemini-3.7-flash. A deployment can override the models with GEMINI_MODEL and GEMINI_FALLBACK_MODEL. Safety stops end generation. The API distinguishes a failed authentication service from an invalid session. Note Themes enforces the existing total before sending the confirmed selection. Capture still opens its review screen, and Coach proposals still require confirmation.

Verification included a production build, 14 Node tests with simulated Firebase and Gemini responses, and a Chromium exercise of all seven feature screens with synthetic responses. The browser imported the sample through File Manager. The 90-day sample produced 89 model rows and 69 walk-forward predictions. It contains synthetic data generated with the project’s existing demo generator. The on-device forecast, what-if calculation, backtest, mood drivers, experiment analysis and nudge reward update were also exercised.

The public deployment returned 401 to unauthenticated requests on all seven routes. Signed-in production generation, answer quality and end-to-end latency still need to be measured after deployment. Open the site with ?ai-check=1, sign in, and select Run live AI checks in Settings. The checks submit synthetic examples, including a Coach tool round-trip, and display each result and elapsed time. Provider availability, quotas and network conditions affect the result.

### December 7, 2026 — Production outage follow-up

The signed-in checks still passed only three of seven cloud features after the model switch. Production logs showed both Gemini models returning HTTP 503 for Capture and several primary attempts ending at the eight-second deadline. Changing model names alone did not resolve the outage.

Codex added on-device operations for supported inputs. Local-only mode runs these immediately. In cloud mode the server marks exhausted transient failures, allowing the client to show a device result and pause normal cloud attempts for 30 seconds. Cloud diagnostics bypass this pause and report only cloud responses. The device checks run separately in local-only mode. Sign-in errors and provider safety stops do not trigger automatic recovery.

Device results are labeled. Capture recognizes explicit quantities and opens its review screen. Insights and Report summarize logged days. Chat supports defined numeric queries and dates. Coach can read an overview or use the existing trained mood forecast. Note Themes counts words by distinct notes and the journaling card keeps its built-in question bank. Open-ended generation, nuanced interpretation and multilingual free-text understanding still depend on the cloud. Most device command patterns use English.

The production build and 21 automated tests passed locally. A simulated provider outage also exercised the shared client and all seven device paths, including a Coach tool round-trip, and verified zero network requests in local-only mode. This patch still requires deployment and verification in the user's signed-in browser.

### December 7, 2026 - Signed-in production verification

All seven on-device checks passed on the deployed app. Each displayed 0.0 s at the timer's one-decimal precision. Four of seven live Gemini checks passed: AI Insights (7.8 s), Ask Your Data (6.8 s), Note Themes (1.4 s), and Journal Prompt (1.0 s). Capture, AI Coach, and Weekly Report returned unavailable in this run. The device checks verify the built-in features independently of Gemini availability.
