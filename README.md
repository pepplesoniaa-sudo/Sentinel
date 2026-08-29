Sentinel: A Brief Introduction

What it is

Sentinel is a mobile safety app for people in Nigeria who are in physical danger and cannot make a normal phone call. The person presses one discreet button, and the app quietly alerts their trusted contacts, nearby trained helpers, partner rescue groups, and emergency services. It sends the person's location and can keep a tamper-proof record of what happened.

The problem it solves

When someone faces kidnapping, robbery, assault, or domestic violence, the worst moment to unlock a phone, dial, and explain is the moment of danger itself. A visible call can make things worse. Sentinel shrinks the time between "I am in danger" and "a capable person knows where I am and what is happening."

Who it is for

At-risk commuters, survivors of domestic violence whose attacker may be holding their phone, their trusted family contacts, rescue-group dispatchers, and people in rural areas with weak phone signal.

How it is built to work in Nigeria

The app expects patchy mobile data, frequent power loss, and many people on basic phones. So text messages and phone-network codes are treated as first-class ways to send an alert, not afterthoughts. It works even when the internet does not.


# Sentinel Design Tokens Converter & System Documentation

This repository contains the design tokens converter engine and design system architecture for **Sentinel**.

It processes `design-tokens.tokens.json` into production-ready CSS Custom Properties, JavaScript/TypeScript modules, SCSS variables, JSON, and an Interactive Visual Documentation Portal.

---

## 🚀 Quick Start

### 1. Convert Design Tokens

Run the token converter script:

```bash
npm run build:tokens
```

Or using Node directly:

```bash
node convert-tokens.js
```

### 2. View Visual Token Documentation Portal

Open [`dist/index.html`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/index.html) in your browser to interactively view and search all tokens, copy CSS variables, and inspect swatches.

---

## 🎨 Color System Rules

The Sentinel Design System enforces a strict two-tier color hierarchy:

1. **Primitive Colors (`--primitive-*`)**
   - Foundation palettes & raw reference colors (e.g. `primary100`, `neutral90`).
   - ⚠️ **DO NOT USE DIRECTLY IN UI COMPONENTS.**
2. **Color Roles (`--color-*`)**
   - Semantic rules for UI components (e.g. `--color-primary`, `--color-surface`, `--color-on-primary`, `--color-outline`).
   - ✅ **ALWAYS USE COLOR ROLES IN UI COMPONENTS.**

For complete architecture details and integration examples, see [`DESIGN_SYSTEM.md`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/DESIGN_SYSTEM.md).

---

## 📁 Output Directory (`dist/`)

After running `npm run build:tokens`, the generated files in `dist/` are:

- [`dist/tokens.css`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.css) - CSS Custom Properties (`:root`).
- [`dist/tokens.js`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.js) - ES Module with JSDoc UI usage deprecation warnings.
- [`dist/tokens.d.ts`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.d.ts) - TypeScript definition file.
- [`dist/tokens.scss`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.scss) - SCSS variables.
- [`dist/tokens.json`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.json) - Resolved token tree.
- [`dist/index.html`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/index.html) - Interactive visual token explorer.

---

## 📄 License

MIT © Sentinel Design System Team
