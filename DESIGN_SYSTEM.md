# Sentinel Design System - Color System & Design Token Documentation

Welcome to the **Sentinel Design System** token documentation. This document provides a complete guide to our design system tokens, color system rules, transformation pipeline, and integration guidelines.

---

## 🎨 The Color System Architecture

The Sentinel Design System implements a **two-tier color architecture** inspired by modern design system standards (W3C Design Tokens Specification & Material Design 3). 

Separating color tokens into two distinct layers ensures **maintainability**, **themeability**, and **strict visual consistency**.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          FOUNDATION LAYER                               │
│                   PRIMITIVE COLORS (Reference Only)                     │
│  e.g., primary100 (#ffffff), primary90 (#e8afff), neutral10 (#1c1b1d)    │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ (Referenced by Alias)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                             SEMANTIC LAYER                              │
│                      COLOR ROLES (UI Applied Rules)                     │
│    e.g., --color-primary, --color-on-primary, --color-surface-container │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ (Consumed directly)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                              UI LAYER                                   │
│            UI Components (Buttons, Cards, Modals, Forms)               │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 1. Primitive Colors (Foundational / Reference Only)

- **Definition**: Raw color values and tonal palettes (e.g. `primary10`, `primary40`, `primary100`, `neutral99`).
- **CSS Variable Prefix**: `--primitive-*` (or `--ref-*`)
- **JS Object**: `primitiveColors`
- **Rule**: ⚠️ **DO NOT APPLY DIRECTLY TO UI COMPONENTS.**
- **Rationale**: Primitive colors represent fixed palette swatches. Directly using raw hex/primitive colors inside UI components breaks dark mode, multi-tenant white-labeling, and theme-ability. If a primitive color value changes, component styles should not have to be manually edited.

### 2. Color Roles (UI Applied Rules)

- **Definition**: Semantic rules mapping intent and component context (e.g. `primary`, `on primary`, `surface`, `on surface`, `error`, `outline`).
- **CSS Variable Prefix**: `--color-*`
- **JS Object**: `colorRoles`
- **Rule**: ✅ **ALWAYS USE COLOR ROLES IN UI COMPONENTS.**
- **Rationale**: Color Roles specify *how* and *where* a color is used on UI components:
  - `--color-primary`: Main brand color for key actions (buttons, active tabs).
  - `--color-on-primary`: Text & icon color displayed *on top of* primary background.
  - `--color-primary-container`: Soft container background for secondary key elements.
  - `--color-on-primary-container`: Text & icon color displayed *on top of* primary container background.
  - `--color-surface`: Background color for main app surfaces.
  - `--color-on-surface`: Body text color rendered over surface backgrounds.
  - `--color-outline`: Border color for inputs, dividers, and card borders.

---

## 🛠️ Token Converter Script (`convert-tokens.js`)

`convert-tokens.js` is a zero-dependency, high-performance Node.js script that reads `design-tokens.tokens.json`, parses all 346 design tokens, resolves nested reference paths, and builds production distribution files in the `dist/` directory.

### Key Capabilities

1. **Recursive Alias Resolution Engine**:
   - Resolves reference paths like `{primitive colors.primary color palette.primary90}` into exact CSS variable aliasing:
     ```css
     --color-primary-container: var(--primitive-primary-color-palette-primary90, #e8afff);
     ```
2. **Smart Key Normalization**:
   - Handles space/hyphen variations between Figma tokens and JSON keys (e.g., `neutral-variant-50` vs `neutral variant 50`).
3. **Color Formatting**:
   - Normalizes 8-digit Hex (`#741bcdff`) to 6-digit Hex (`#741bcd`) when 100% opaque, or standard `rgba()` for semi-transparent values.
4. **Shadow & Elevation Compiler**:
   - Converts Figma `custom-shadow` dropShadow objects (`offsetX`, `offsetY`, `radius`, `spread`, `color`) to valid CSS `box-shadow` property strings.
5. **Multi-Format Generation**:
   - Generates CSS, JS (ES Module), TypeScript (`.d.ts`), SCSS, JSON, and an Interactive Visual HTML Portal.

---

## 📦 Generated Output Artifacts (`dist/`)

Running `npm run build:tokens` (or `node convert-tokens.js`) generates the following files in `dist/`:

| File | Format | Description |
| :--- | :--- | :--- |
| [`dist/tokens.css`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.css) | CSS Custom Properties | `:root` block with clear `--primitive-*` vs `--color-*` rules, `--spacing-*`, `--typography-*`, `--shadow-*`. |
| [`dist/tokens.js`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.js) | ES Module | Exported JS objects with JSDoc usage deprecation warnings for primitive colors. |
| [`dist/tokens.d.ts`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.d.ts) | TypeScript | Type definitions for auto-completion in TypeScript projects. |
| [`dist/tokens.scss`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.scss) | SCSS | SCSS variables (`$primitive-*` vs `$color-*`). |
| [`dist/tokens.json`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/tokens.json) | JSON | Flattened, resolved JSON token array with complete metadata. |
| [`dist/index.html`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/index.html) | HTML Portal | Interactive documentation viewer with live swatches, search, copy-to-clipboard buttons. |

---

## 💻 Developer Integration Guidelines

### 1. Plain CSS / HTML

Import `dist/tokens.css` at the root of your HTML page or inside your main stylesheet:

```html
<link rel="stylesheet" href="./dist/tokens.css">
```

```css
/* Correct Usage */
.btn-primary {
  background-color: var(--color-primary);
  color: var(--color-on-primary);
  padding: var(--spacing-medium-spacing);
  border-radius: 8px;
  box-shadow: var(--shadow-umbra-key-shadow-hard);
}

.card {
  background-color: var(--color-surface);
  color: var(--color-on-surface);
  border: 1px solid var(--color-outline);
}

/* ❌ INCORRECT USAGE - DO NOT USE PRIMITIVES DIRECTLY */
.btn-primary-bad {
  background-color: var(--primitive-key-colors-group-primary-key-color); /* WRONG! */
}
```

### 2. JavaScript / React / Vue

```javascript
import { colorRoles, spacing } from './dist/tokens.js';

const PrimaryButton = ({ children }) => {
  return (
    <button style={{
      backgroundColor: colorRoles.primary.value,
      color: colorRoles.onPrimary.value,
      padding: spacing.mediumSpacing.value
    }}>
      {children}
    </button>
  );
};
```

### 3. SCSS / Sass

```scss
@import './dist/tokens.scss';

.card-header {
  background-color: $color-primary-container;
  color: $color-on-primary-container;
  padding: $spacing-base-spacing;
}
```

---

## 🌐 Interactive Documentation Portal

To explore tokens visually:
Open [`dist/index.html`](file:///c:/Users/HP/OneDrive/Desktop/Sentinel/dist/index.html) in any browser to:
- Browse Color Swatches with live copy-to-clipboard CSS variables.
- Filter tokens in real-time by name, hex value, or token path.
- Inspect Typography specs and live rendered specimen sentences.
- View Spacing scale bars.
- Preview Shadow & Elevation effects.

---

## ⚙️ Running the Converter CLI

```bash
# Build tokens
npm run build:tokens

# Or directly with node
node convert-tokens.js
```
