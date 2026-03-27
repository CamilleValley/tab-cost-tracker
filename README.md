# Tab Cost Tracker Chrome Extension

## Overview
Tab Cost Tracker is a local-first Chrome extension MVP that shows how much active browsing time on selected domains is costing the user based on a configurable hourly rate.

## Features
- Set an hourly rate for cost calculation
- Configure tracked domains (one per line)
- Track only the active/focused tab on tracked domains
- Show current tab cost in the popup
- Show today's accumulated cost in the popup
- Reset today's total from the popup
- Persist settings and daily totals locally in Chrome storage

## Installation
1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `chrome-extension-mvp` folder
5. Pin the extension if desired

## Configuration
1. Open the extension options page
2. Set an hourly rate (for example `50`)
3. Enter tracked domains one per line (for example `facebook.com`)
4. Click **Save**

## Usage
- Visit a tracked domain in the active focused tab
- Open the popup to view current tab cost and today's total
- Use **Reset Today's Total** to zero the current day counter

## Delivery Location
This MVP is implemented in:
`C:\Users\camil\.openclaw\workspace-dev\chrome-extension-mvp`

## Verified Checks
The following checks were actually run during review:
- `node -c src/background.js`
- `node -c src/options.js`
- `node -c src/popup.js`
- manifest JSON parse check

## Not Yet Verified
- Real browser loading through `chrome://extensions`
- End-to-end runtime behavior inside Chrome

## File Structure
- `manifest.json`
- `src/background.js`
- `src/options.html`
- `src/options.js`
- `src/popup.html`
- `src/popup.js`

## Notes
- Icons were removed from the manifest so the unpacked extension can load without missing asset references.
- Content overlay remains out of scope for this MVP.
