# Sentinel Development Journal

---

## Entry 1

**Date:** 2026-08-29
**Goal:** Create the design token file

Created `design-tokens.tokens.json` — the single source of truth for all Sentinel design decisions including colors, typography, spacing, and elevation. This file feeds the token converter pipeline.

---

## Entry 2

**Date:** 2026-08-29
**Goal:** Create login and sign-up form (`auth.html`, `auth.css`, `auth.js`)

Built the authentication UI for Sentinel — a discreet, minimal login and registration screen optimized for fast access in emergency situations.

### ⚠️ Error Observed

> `Also define the standard property 'background-clip' for compatibility`

**🔍 Why This Warning Occurred:**

When creating gradient text effects in CSS, vendor-prefixed properties like `-webkit-background-clip: text;` are used so older WebKit/Blink browsers (Safari, older Chrome/Edge) crop the background gradient to the shape of the text.

Modern CSS standardized `background-clip: text;` as the official property name. IDE CSS linters flag a warning whenever a vendor-prefixed property (like `-webkit-background-clip`) is present **without** its standard counterpart (`background-clip`), to prevent cross-browser compatibility issues.

**🛠️ Solution Applied:**

Added the standard `background-clip: text;` property directly below `-webkit-background-clip: text;` in `convert-tokens.js` and regenerated `dist/index.html`:

```css
h1 {
  font-size: 2.75rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  margin-bottom: 12px;
  background: linear-gradient(to right, #ffffff, #c4b5fd);
  -webkit-background-clip: text; /* Legacy WebKit support */
  background-clip: text;         /* Standard CSS specification */
  -webkit-text-fill-color: transparent;
}
```

✅ The warning has been completely resolved.

---

## Entry 3

**Date:** 2026-08-29
**Goal:** Push all project files to GitHub

### 🔍 Problem Identified

Files were missing from the GitHub repository at `https://github.com/pepplesoniaa-sudo/Sentinel`. Only 1 commit existed (`docs: set up initial project files including README and journal`). All current files were either **untracked** (never committed) or **modified but not staged**.

**Files affected:**

| Status | Files |
|--------|-------|
| Modified (unstaged) | `auth.css`, `auth.html`, `auth.js` |
| Deleted (unstaged) | `dist/index.html`, `dist/tokens.css`, `dist/tokens.d.ts`, `dist/tokens.js`, `dist/tokens.json`, `dist/tokens.scss` |
| Untracked (never committed) | `index.html`, `tokens.css`, `tokens.js`, `tokens.d.ts`, `tokens.json`, `tokens.scss` |

### 🛠️ Process Applied

**Step 1 — Stage all changes:**
```bash
git add .
```
This stages every new, modified, and deleted file so Git tracks them for the next commit.

**Step 2 — Commit with a descriptive message:**
```bash
git commit -m "feat: add all project files — tokens, auth UI, and dist outputs"
```
Creates a snapshot of the staged changes in the local repository history.

**Step 3 — Push to GitHub:**
```bash
git push origin master
```
Uploads the commit to the remote `origin` (GitHub) on the `master` branch, making all files visible in the repository.

✅ All files are now live on GitHub at `https://github.com/pepplesoniaa-sudo/Sentinel`.

---

## File Structure (as of 2026-08-29)

```
Sentinel/
├── design-tokens.tokens.json   # Source of truth for all design tokens
├── convert-tokens.js            # Token converter — generates all dist/ outputs
├── tokens.css                   # CSS Custom Properties (:root)
├── tokens.js                    # ES Module with JSDoc warnings
├── tokens.d.ts                  # TypeScript definitions
├── tokens.json                  # Resolved token tree (JSON)
├── tokens.scss                  # SCSS variables
├── index.html                   # Interactive visual token explorer
├── auth.html                    # Login / Sign-up form
├── auth.css                     # Auth UI styles
├── auth.js                      # Auth form logic
├── package.json                 # npm scripts (build:tokens)
├── DESIGN_SYSTEM.md             # Full design system architecture docs
├── README.md                    # Project overview and quick-start guide
└── journal.md                   # This development journal
```