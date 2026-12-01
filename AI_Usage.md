# AI Usage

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
- Multi-language (part 1): generated with Claude (chat). Lightweight custom i18n (context + translation dictionaries) instead of a library, English/Hindi/Gujarati, language remembered in localStorage, falls back to English for missing keys. Header, tabs, theme picker and onboarding translated so far.