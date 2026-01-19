# Contineo SGPA Predictor (Chrome Extension)

## What it does
- Reads your subject-wise CIE marks from the Contineo student portal page.
- Uses your selected Branch + Semester curriculum credits to estimate SGPA.
- Stores only the selected profile + last run status in `chrome.storage.local`.

## Before publishing (required for Chrome Web Store)
1. **Add icons**
   - Create PNG icons: `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`.
   - Then add to `manifest.json`:
     ```json
     "icons": {
       "16": "icons/icon16.png",
       "48": "icons/icon48.png",
       "128": "icons/icon128.png"
     }
     ```
2. **Write a privacy policy** (even if you collect no data)
   - State: no external servers, no selling, only local storage, only runs on `crce-students.contineo.in`.
3. **Prepare store assets**
   - 1–2 screenshots of the popup running.
   - A clear description + “single purpose” statement.

## Test locally
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder: `contineo-sgpa-extension final`
5. Open the Contineo dashboard in a tab and click the extension icon.

## Publish to Chrome Web Store
1. Create a developer account: https://chrome.google.com/webstore/devconsole
2. Click **New item**
3. Upload a ZIP of the extension folder (see below)
4. Fill listing fields (name/description/category), upload icons + screenshots
5. Submit for review

### Create the ZIP (Windows)
- Zip the *contents* of the folder (so `manifest.json` is at the root of the ZIP).

## Permissions justification (for review)
- `storage`: save your Branch/Sem selection + job status.
- `activeTab`: interact with the currently open Contineo tab after you click “Calculate”.
- `host_permissions`: limited to `https://crce-students.contineo.in/*`.
