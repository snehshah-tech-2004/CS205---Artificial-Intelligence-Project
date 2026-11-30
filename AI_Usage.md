# AI Usage

## Tools used
- Cursor
- Claude (planning and prompts)

## Log
- Dark mode + mobile layout: Cursor agent. Reviewed diffs, rejected changes outside styling.
- Sleep tracker: generated with Claude (chat) because the Cursor free quota ran out. Updated storage.js so mood and sleep are saved together.
- Exercise log: generated with Claude (chat). Added input validation, weekly totals, chart; fixed a dev-only bug where hot reload wiped saved data by loading state from localStorage on startup.