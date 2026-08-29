/**
 * Sentinel Design System - Design Token Converter & Documentation Generator
 * -------------------------------------------------------------------------
 * Converts W3C / Figma Design Tokens JSON into production-ready artifacts:
 *   - dist/tokens.css   (CSS Custom Properties with Primitive vs UI Rules separation)
 *   - dist/tokens.js    (ES Module with JSDoc UI Usage Rules)
 *   - dist/tokens.d.ts  (TypeScript Type Declarations)
 *   - dist/tokens.scss  (SCSS Variables)
 *   - dist/tokens.json  (Resolved Token Tree with Metadata)
 *   - dist/index.html   (Interactive Visual Token Explorer & Documentation Portal)
 *
 * @author Sentinel Design System Team
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INPUT_FILE = path.join(__dirname, 'design-tokens.tokens.json');
const DIST_DIR = path.join(__dirname, 'dist');

// Utility helpers for string conversion
function sanitizeName(str) {
  return str
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim();
}

function toKebabCase(str) {
  return sanitizeName(str)
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

function toCamelCase(str) {
  const kebab = toKebabCase(str);
  return kebab.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
}

function toPascalCase(str) {
  const camel = toCamelCase(str);
  return camel.charAt(0).toUpperCase() + camel.slice(1);
}

// Color value formatting (Hex8 #RRGGBBAA -> Hex6 or rgba)
function formatColorValue(colorStr) {
  if (!colorStr || typeof colorStr !== 'string') return colorStr;

  const hexMatch = colorStr.match(/^#([0-9a-fA-F]{8})$/);
  if (hexMatch) {
    const raw = hexMatch[1];
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    const a = parseInt(raw.slice(6, 8), 16) / 255;

    if (a === 1) {
      return `#${raw.slice(0, 6).toLowerCase()}`;
    } else {
      const alphaFixed = Number(a.toFixed(2));
      return `rgba(${r}, ${g}, ${b}, ${alphaFixed})`;
    }
  }

  const hex6Match = colorStr.match(/^#([0-9a-fA-F]{6})$/);
  if (hex6Match) {
    return colorStr.toLowerCase();
  }

  return colorStr;
}

// Convert Figma shadow object to CSS box-shadow
function shadowToCss(shadowObj) {
  if (!shadowObj || typeof shadowObj !== 'object') return shadowObj;
  const { offsetX = 0, offsetY = 0, radius = 0, spread = 0, color = '#000000' } = shadowObj;
  const formattedColor = formatColorValue(color);
  return `${offsetX}px ${offsetY}px ${radius}px ${spread}px ${formattedColor}`;
}

// Traverse object to find token path value with smart fallback for hyphen/space key variations
function getPathValue(obj, pathArray) {
  let curr = obj;
  for (const rawKey of pathArray) {
    if (!curr || typeof curr !== 'object') return undefined;

    if (rawKey in curr) {
      curr = curr[rawKey];
      continue;
    }

    // Try space vs hyphen normalization fallback
    const keyWithSpaces = rawKey.replace(/-/g, ' ');
    if (keyWithSpaces in curr) {
      curr = curr[keyWithSpaces];
      continue;
    }

    const keyWithHyphens = rawKey.replace(/\s+/g, '-');
    if (keyWithHyphens in curr) {
      curr = curr[keyWithHyphens];
      continue;
    }

    // Try stripping all separators
    const normalizedTarget = rawKey.replace(/[\s-_]/g, '').toLowerCase();
    const foundKey = Object.keys(curr).find(
      k => k.replace(/[\s-_]/g, '').toLowerCase() === normalizedTarget
    );

    if (foundKey) {
      curr = curr[foundKey];
    } else {
      return undefined;
    }
  }
  return curr;
}

// Main Converter Engine Class
class TokenConverter {
  constructor(rawTokens) {
    this.rawTokens = rawTokens;
    this.flattenedTokens = [];
    this.resolvedMap = new Map();
  }

  process() {
    this.flattenTokensRecursively(this.rawTokens, []);
    this.resolveReferences();
  }

  flattenTokensRecursively(node, currentPath) {
    if (!node || typeof node !== 'object') return;

    // Check if node is a token leaf node (has 'value' or 'type')
    if ('value' in node || 'type' in node) {
      const pathStr = currentPath.join('.');
      const category = currentPath[0];
      let tokenType = node.type || 'unknown';

      let isPrimitive = category === 'primitive colors';
      let isColorRole = category === 'color roles';
      let isSpacing = category === 'spacing collection';
      let isTypography = currentPath[0] === 'typography';
      let isEffect = category === 'effect';

      this.flattenedTokens.push({
        path: currentPath,
        pathStr,
        category,
        tokenType,
        rawValue: node.value,
        description: node.description || null,
        isPrimitive,
        isColorRole,
        isSpacing,
        isTypography,
        isEffect,
        originalNode: node
      });
      return;
    }

    // Recursive traversal for nested groups
    for (const [key, child] of Object.entries(node)) {
      this.flattenTokensRecursively(child, [...currentPath, key]);
    }
  }

  resolveValue(token, visited = new Set()) {
    const { pathStr, rawValue, tokenType, isEffect } = token;

    if (visited.has(pathStr)) {
      console.warn(`[Warning] Circular reference detected at: ${pathStr}`);
      return rawValue;
    }
    visited.add(pathStr);

    // Handle Shadow Objects
    if (tokenType === 'custom-shadow' || isEffect) {
      if (typeof rawValue === 'object') {
        return shadowToCss(rawValue);
      }
    }

    // Handle String Aliases e.g. "{primitive colors.key colors group.primary key color}"
    if (typeof rawValue === 'string') {
      const aliasMatch = rawValue.match(/^\{([^}]+)\}$/);
      if (aliasMatch) {
        const targetPathStr = aliasMatch[1];
        const targetPathArray = targetPathStr.split('.');
        const targetTokenNode = getPathValue(this.rawTokens, targetPathArray);

        if (targetTokenNode) {
          const targetToken = {
            pathStr: targetPathStr,
            rawValue: targetTokenNode.value,
            tokenType: targetTokenNode.type || 'unknown',
            isEffect: targetPathArray[0] === 'effect'
          };
          const resolvedTargetValue = this.resolveValue(targetToken, visited);
          return formatColorValue(resolvedTargetValue);
        } else {
          console.warn(`[Warning] Unresolved reference token path: ${targetPathStr} in ${pathStr}`);
          return rawValue;
        }
      }
    }

    // Direct values
    if (tokenType === 'color' && typeof rawValue === 'string') {
      return formatColorValue(rawValue);
    }

    if (tokenType === 'dimension' && typeof rawValue === 'number') {
      return `${rawValue}px`;
    }

    return rawValue;
  }

  resolveReferences() {
    for (const token of this.flattenedTokens) {
      const resolvedVal = this.resolveValue(token);
      token.resolvedValue = resolvedVal;

      // Determine CSS Variable Name & SCSS Name & JS Key Name
      let cssPrefix = 'token';
      let roleTypeTag = 'general';

      if (token.isPrimitive) {
        cssPrefix = 'primitive';
        roleTypeTag = 'PRIMITIVE (Reference Only - Do Not Apply Directly in UI)';
      } else if (token.isColorRole) {
        cssPrefix = 'color';
        roleTypeTag = 'COLOR ROLE (UI Applied - Use in UI Components)';
      } else if (token.isSpacing) {
        cssPrefix = 'spacing';
        roleTypeTag = 'SPACING';
      } else if (token.isTypography) {
        cssPrefix = 'typography';
        roleTypeTag = 'TYPOGRAPHY';
      } else if (token.isEffect) {
        cssPrefix = 'shadow';
        roleTypeTag = 'EFFECT / SHADOW';
      }

      // Generate clean variable names
      const pathWithoutCategory = token.path.slice(1);
      const kebabSubPath = pathWithoutCategory.map(toKebabCase).join('-');
      const camelSubPath = pathWithoutCategory.map(toCamelCase).join('.');

      token.cssVarName = `--${cssPrefix}-${kebabSubPath}`;
      token.scssVarName = `$${cssPrefix}-${kebabSubPath}`;
      token.jsPropPath = `${toCamelCase(token.category)}.${camelSubPath}`;
      token.roleTypeTag = roleTypeTag;

      // Extract alias reference CSS variable name if rawValue is a token reference
      if (typeof token.rawValue === 'string' && token.rawValue.startsWith('{')) {
        const refPathStr = token.rawValue.replace(/^\{|\}$/g, '');
        const refPathArray = refPathStr.split('.');
        const refCategory = refPathArray[0];
        const refSubPath = refPathArray.slice(1).map(toKebabCase).join('-');
        let refPrefix = 'token';
        if (refCategory === 'primitive colors') refPrefix = 'primitive';
        else if (refCategory === 'color roles') refPrefix = 'color';
        token.cssAliasVar = `--${refPrefix}-${refSubPath}`;
      }

      this.resolvedMap.set(token.pathStr, token);
    }
  }

  // Generator: CSS
  generateCSS() {
    let css = `/**
 * Sentinel Design System - Compiled CSS Custom Properties
 * Generated automatically from design-tokens.tokens.json
 * 
 * DESIGN SYSTEM COLOR RULE ARCHITECTURE:
 * =========================================================================
 * 1. PRIMITIVE COLORS (--primitive-*):
 *    Foundational reference tokens (raw hex scales). 
 *    ⚠️ DO NOT APPLY DIRECTLY TO UI COMPONENTS.
 * 
 * 2. COLOR ROLES (--color-*):
 *    Semantic UI color rules (background, text, surface, border, state).
 *    ✅ ALWAYS USE THESE IN UI COMPONENTS.
 * =========================================================================
 */

:root {
`;

    // Group by category
    const categories = [
      { key: 'primitive colors', title: '1. PRIMITIVE COLORS (Foundations - Reference Only / Non-UI Direct)' },
      { key: 'color roles', title: '2. COLOR ROLES (Semantic Rules - Applied directly to UI)' },
      { key: 'spacing collection', title: '3. SPACING COLLECTION' },
      { key: 'typography', title: '4. TYPOGRAPHY TOKENS' },
      { key: 'effect', title: '5. EFFECTS & SHADOWS' }
    ];

    for (const cat of categories) {
      const catTokens = this.flattenedTokens.filter(t => t.category === cat.key);
      if (catTokens.length === 0) continue;

      css += `\n  /* ========================================================================= */\n`;
      css += `  /* ${cat.title} */\n`;
      css += `  /* ========================================================================= */\n`;

      for (const t of catTokens) {
        if (t.cssAliasVar) {
          css += `  ${t.cssVarName}: var(${t.cssAliasVar}, ${t.resolvedValue});\n`;
        } else {
          css += `  ${t.cssVarName}: ${t.resolvedValue};\n`;
        }
      }
    }

    css += `}\n`;
    return css;
  }

  // Generator: JavaScript ES Module
  generateJS() {
    const primitives = {};
    const colorRoles = {};
    const spacing = {};
    const typography = {};
    const effects = {};

    for (const t of this.flattenedTokens) {
      const subPath = t.path.slice(1);

      if (t.isPrimitive) {
        this.setDeepObject(primitives, subPath.map(toCamelCase), {
          value: t.resolvedValue,
          rawValue: t.rawValue,
          cssVar: t.cssVarName,
          usageNote: "REFERENCE ONLY: Do not apply directly to UI components."
        });
      } else if (t.isColorRole) {
        this.setDeepObject(colorRoles, subPath.map(toCamelCase), {
          value: t.resolvedValue,
          rawValue: t.rawValue,
          cssVar: t.cssVarName,
          usageNote: "UI RULE: Apply directly to UI components."
        });
      } else if (t.isSpacing) {
        this.setDeepObject(spacing, subPath.map(toCamelCase), {
          value: t.resolvedValue,
          cssVar: t.cssVarName
        });
      } else if (t.isTypography) {
        this.setDeepObject(typography, subPath.map(toCamelCase), {
          value: t.resolvedValue,
          cssVar: t.cssVarName
        });
      } else if (t.isEffect) {
        this.setDeepObject(effects, subPath.map(toCamelCase), {
          value: t.resolvedValue,
          cssVar: t.cssVarName
        });
      }
    }

    return `/**
 * Sentinel Design System - JavaScript Design Tokens Module
 * Generated automatically from design-tokens.tokens.json
 */

/**
 * PRIMITIVE COLORS (FOUNDATION / REFERENCE ONLY)
 * ⚠️ DO NOT USE DIRECTLY IN UI COMPONENTS. Use \`colorRoles\` instead.
 */
export const primitiveColors = ${JSON.stringify(primitives, null, 2)};

/**
 * COLOR ROLES (UI SEMANTIC RULES)
 * ✅ USE THESE SEMANTIC TOKENS IN YOUR UI COMPONENTS (buttons, cards, typography, etc.).
 */
export const colorRoles = ${JSON.stringify(colorRoles, null, 2)};

/**
 * SPACING COLLECTION
 */
export const spacing = ${JSON.stringify(spacing, null, 2)};

/**
 * TYPOGRAPHY SPECIFICATIONS
 */
export const typography = ${JSON.stringify(typography, null, 2)};

/**
 * EFFECTS & SHADOWS
 */
export const effects = ${JSON.stringify(effects, null, 2)};

export default {
  primitiveColors,
  colorRoles,
  spacing,
  typography,
  effects
};
`;
  }

  // Generator: TypeScript Declaration
  generateTS() {
    return `/**
 * Sentinel Design System - TypeScript Definitions
 */

export interface TokenLeaf {
  value: string | number;
  rawValue?: string | object;
  cssVar: string;
  usageNote?: string;
}

export declare const primitiveColors: Record<string, any>;
export declare const colorRoles: Record<string, any>;
export declare const spacing: Record<string, any>;
export declare const typography: Record<string, any>;
export declare const effects: Record<string, any>;

declare const tokens: {
  primitiveColors: typeof primitiveColors;
  colorRoles: typeof colorRoles;
  spacing: typeof spacing;
  typography: typeof typography;
  effects: typeof effects;
};

export default tokens;
`;
  }

  // Generator: SCSS Variables
  generateSCSS() {
    let scss = `// Sentinel Design System - SCSS Variables\n\n`;

    scss += `// =========================================================================\n`;
    scss += `// PRIMITIVE COLORS (REFERENCE ONLY - DO NOT APPLY DIRECTLY TO UI COMPONENTS)\n`;
    scss += `// =========================================================================\n`;
    for (const t of this.flattenedTokens.filter(x => x.isPrimitive)) {
      scss += `${t.scssVarName}: ${t.resolvedValue};\n`;
    }

    scss += `\n// =========================================================================\n`;
    scss += `// COLOR ROLES (UI SEMANTIC RULES - APPLY DIRECTLY TO UI COMPONENTS)\n`;
    scss += `// =========================================================================\n`;
    for (const t of this.flattenedTokens.filter(x => x.isColorRole)) {
      scss += `${t.scssVarName}: ${t.resolvedValue};\n`;
    }

    scss += `\n// SPACING\n`;
    for (const t of this.flattenedTokens.filter(x => x.isSpacing)) {
      scss += `${t.scssVarName}: ${t.resolvedValue};\n`;
    }

    scss += `\n// TYPOGRAPHY\n`;
    for (const t of this.flattenedTokens.filter(x => x.isTypography)) {
      scss += `${t.scssVarName}: ${t.resolvedValue};\n`;
    }

    scss += `\n// EFFECTS\n`;
    for (const t of this.flattenedTokens.filter(x => x.isEffect)) {
      scss += `${t.scssVarName}: ${t.resolvedValue};\n`;
    }

    return scss;
  }

  // Generator: Resolved JSON Tree
  generateJSON() {
    return JSON.stringify(this.flattenedTokens, null, 2);
  }

  // Generator: Interactive HTML Documentation Portal
  generateHTMLDocs() {
    const primitives = this.flattenedTokens.filter(t => t.isPrimitive);
    const colorRoles = this.flattenedTokens.filter(t => t.isColorRole);
    const spacing = this.flattenedTokens.filter(t => t.isSpacing);
    const effects = this.flattenedTokens.filter(t => t.isEffect);

    // Group typography by style name e.g. caption, overline, etc.
    const typographyTokens = this.flattenedTokens.filter(t => t.isTypography);
    const typoGroups = {};
    for (const t of typographyTokens) {
      const styleName = t.path[1];
      const propName = t.path[2];
      if (!typoGroups[styleName]) typoGroups[styleName] = {};
      typoGroups[styleName][propName] = t.resolvedValue;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sentinel Design System - Token Documentation Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fira+Code:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="tokens.css">
  <style>
    :root {
      --bg-main: #0f172a;
      --bg-card: #1e293b;
      --bg-card-hover: #334155;
      --border-color: #334155;
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
      --accent-primary: #8b5cf6;
      --accent-success: #10b981;
      --accent-warning: #f59e0b;
      --accent-danger: #ef4444;
      --radius: 12px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', sans-serif;
      background-color: var(--bg-main);
      color: var(--text-main);
      line-height: 1.5;
      padding-bottom: 60px;
    }

    header {
      background: linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #0f172a 100%);
      padding: 48px 32px;
      border-bottom: 1px solid var(--border-color);
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    .header-content {
      max-width: 1280px;
      margin: 0 auto;
    }
    .badge {
      display: inline-block;
      padding: 6px 12px;
      background: rgba(139, 92, 246, 0.2);
      border: 1px solid rgba(139, 92, 246, 0.4);
      color: #c4b5fd;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    h1 {
      font-size: 2.75rem;
      font-weight: 800;
      letter-spacing: -0.025em;
      margin-bottom: 12px;
      background: linear-gradient(to right, #ffffff, #c4b5fd);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle {
      font-size: 1.1rem;
      color: var(--text-muted);
      max-width: 800px;
    }

    /* Container */
    .container {
      max-width: 1280px;
      margin: 32px auto;
      padding: 0 24px;
    }

    /* Architecture Alert Box */
    .architecture-box {
      background: #1e1e38;
      border-left: 6px solid var(--accent-primary);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 40px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    }
    .architecture-box h2 {
      font-size: 1.3rem;
      margin-bottom: 12px;
      color: #a78bfa;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .architecture-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-top: 16px;
    }
    .arch-card {
      background: rgba(15, 23, 42, 0.6);
      padding: 16px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .arch-card.primitive { border-top: 3px solid var(--accent-warning); }
    .arch-card.ui-role { border-top: 3px solid var(--accent-success); }
    .arch-card h3 {
      font-size: 1rem;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .tag-forbidden {
      background: rgba(239, 68, 68, 0.2);
      color: #fca5a5;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 700;
    }
    .tag-allowed {
      background: rgba(16, 185, 129, 0.2);
      color: #6ee7b7;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 700;
    }

    /* Controls Bar */
    .controls {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 32px;
      gap: 16px;
      flex-wrap: wrap;
    }
    .search-box {
      position: relative;
      flex: 1;
      min-width: 280px;
    }
    .search-box input {
      width: 100%;
      padding: 14px 20px;
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      color: #fff;
      font-size: 1rem;
      outline: none;
      transition: border-color 0.2s;
    }
    .search-box input:focus {
      border-color: var(--accent-primary);
    }
    .tabs {
      display: flex;
      gap: 8px;
      background: var(--bg-card);
      padding: 6px;
      border-radius: 10px;
      border: 1px solid var(--border-color);
    }
    .tab-btn {
      padding: 10px 18px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-weight: 600;
      font-size: 0.9rem;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .tab-btn.active {
      background: var(--accent-primary);
      color: #fff;
    }

    /* Token Grid & Swatches */
    .section-title {
      font-size: 1.6rem;
      margin: 40px 0 20px 0;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;
    }

    .card {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius);
      overflow: hidden;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 24px rgba(0,0,0,0.4);
      border-color: #475569;
    }

    .swatch {
      height: 120px;
      width: 100%;
      position: relative;
      display: flex;
      align-items: flex-end;
      padding: 12px;
    }
    .swatch-label {
      background: rgba(0,0,0,0.6);
      backdrop-filter: blur(4px);
      padding: 4px 10px;
      border-radius: 6px;
      font-family: 'Fira Code', monospace;
      font-size: 0.8rem;
      color: #fff;
    }

    .card-body {
      padding: 16px;
    }
    .token-name {
      font-weight: 700;
      font-size: 1rem;
      color: #f8fafc;
      margin-bottom: 4px;
    }
    .token-path {
      font-size: 0.8rem;
      color: var(--text-muted);
      margin-bottom: 12px;
      word-break: break-all;
    }

    .code-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(0,0,0,0.3);
      padding: 8px 12px;
      border-radius: 6px;
      font-family: 'Fira Code', monospace;
      font-size: 0.8rem;
      margin-top: 6px;
      color: #cbd5e1;
    }
    .copy-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      font-size: 0.75rem;
      padding: 2px 6px;
      border-radius: 4px;
      transition: background 0.2s, color 0.2s;
    }
    .copy-btn:hover {
      background: rgba(255,255,255,0.1);
      color: #fff;
    }

    /* Spacing Items */
    .spacing-visual {
      height: 60px;
      background: rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      padding: 0 16px;
    }
    .spacing-bar {
      height: 24px;
      background: var(--accent-primary);
      border-radius: 4px;
    }

    /* Typography Table */
    .typo-table {
      width: 100%;
      border-collapse: collapse;
      background: var(--bg-card);
      border-radius: var(--radius);
      overflow: hidden;
      border: 1px solid var(--border-color);
    }
    .typo-table th, .typo-table td {
      padding: 16px 20px;
      text-align: left;
      border-bottom: 1px solid var(--border-color);
    }
    .typo-table th {
      background: #0f172a;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      font-size: 0.75rem;
      letter-spacing: 0.05em;
    }
    .typo-preview {
      color: #fff;
    }

    /* Shadow Demo Card */
    .shadow-box {
      height: 100px;
      background: #334155;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: 600;
      margin-bottom: 12px;
    }

    /* Toast Notice */
    .toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: var(--accent-success);
      color: #000;
      padding: 12px 24px;
      border-radius: 8px;
      font-weight: 700;
      box-shadow: 0 10px 20px rgba(0,0,0,0.4);
      display: none;
      z-index: 1000;
    }
  </style>
</head>
<body>

  <header>
    <div class="header-content">
      <span class="badge">Sentinel Design System</span>
      <h1>Design Token Explorer</h1>
      <p class="subtitle">Official documentation portal for Sentinel Primitive Colors (Foundations) and Color Roles (UI Rules), spacing, typography, and shadow effects.</p>
    </div>
  </header>

  <div class="container">
    <!-- Architecture Rule Alert -->
    <div class="architecture-box">
      <h2>⚡ Design System Architecture Rules</h2>
      <p style="color: #cbd5e1;">The Sentinel Design System enforces a strict two-tier color hierarchy for maintainability, theme-ability, and visual consistency across all applications:</p>
      <div class="architecture-grid">
        <div class="arch-card primitive">
          <h3>Primitive Colors <span class="tag-forbidden">DO NOT USE DIRECTLY IN UI</span></h3>
          <p style="font-size: 0.85rem; color: #94a3b8; margin-top: 4px;">Foundational palettes (raw hex values e.g. <code>primary100</code>, <code>neutral90</code>). These act solely as source references for Color Roles.</p>
        </div>
        <div class="arch-card ui-role">
          <h3>Color Roles <span class="tag-allowed">APPLY DIRECTLY TO UI</span></h3>
          <p style="font-size: 0.85rem; color: #94a3b8; margin-top: 4px;">Semantic tokens (e.g. <code>--color-primary</code>, <code>--color-surface</code>, <code>--color-on-primary</code>). Use these variables exclusively in your component styles.</p>
        </div>
      </div>
    </div>

    <!-- Controls -->
    <div class="controls">
      <div class="search-box">
        <input type="text" id="tokenSearch" placeholder="Search tokens by name, CSS variable, or color value..." onkeyup="filterTokens()">
      </div>
      <div class="tabs">
        <button class="tab-btn active" onclick="switchTab('roles')">Color Roles (UI Applied)</button>
        <button class="tab-btn" onclick="switchTab('primitives')">Primitive Colors (Foundations)</button>
        <button class="tab-btn" onclick="switchTab('spacing')">Spacing</button>
        <button class="tab-btn" onclick="switchTab('typography')">Typography</button>
        <button class="tab-btn" onclick="switchTab('effects')">Effects & Shadows</button>
      </div>
    </div>

    <!-- Tab 1: Color Roles (UI Rules) -->
    <div id="tab-roles" class="tab-content">
      <h2 class="section-title">🎨 Color Roles (UI Component Tokens)</h2>
      <div class="grid">
        ${colorRoles.map(t => `
          <div class="card token-card" data-search="${t.pathStr} ${t.cssVarName} ${t.resolvedValue}">
            <div class="swatch" style="background-color: var(${t.cssVarName}, ${t.resolvedValue});">
              <span class="swatch-label">${t.resolvedValue}</span>
            </div>
            <div class="card-body">
              <div class="token-name">${t.path[t.path.length - 1]}</div>
              <div class="token-path">${t.pathStr}</div>
              <div class="code-row">
                <span>${t.cssVarName}</span>
                <button class="copy-btn" onclick="copyText('${t.cssVarName}')">Copy</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Tab 2: Primitive Colors (Foundations) -->
    <div id="tab-primitives" class="tab-content" style="display:none;">
      <h2 class="section-title">🧱 Primitive Colors (Reference Foundational Palettes)</h2>
      <div class="grid">
        ${primitives.map(t => `
          <div class="card token-card" data-search="${t.pathStr} ${t.cssVarName} ${t.resolvedValue}">
            <div class="swatch" style="background-color: ${t.resolvedValue};">
              <span class="swatch-label">${t.resolvedValue}</span>
            </div>
            <div class="card-body">
              <div class="token-name">${t.path[t.path.length - 1]}</div>
              <div class="token-path">${t.pathStr}</div>
              <div class="code-row">
                <span>${t.cssVarName}</span>
                <button class="copy-btn" onclick="copyText('${t.cssVarName}')">Copy</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Tab 3: Spacing -->
    <div id="tab-spacing" class="tab-content" style="display:none;">
      <h2 class="section-title">📐 Spacing Collection</h2>
      <div class="grid">
        ${spacing.map(t => `
          <div class="card token-card" data-search="${t.pathStr} ${t.cssVarName} ${t.resolvedValue}">
            <div class="spacing-visual">
              <div class="spacing-bar" style="width: ${t.resolvedValue};"></div>
            </div>
            <div class="card-body">
              <div class="token-name">${t.path[t.path.length - 1]}</div>
              <div class="token-path">${t.resolvedValue}</div>
              <div class="code-row">
                <span>${t.cssVarName}</span>
                <button class="copy-btn" onclick="copyText('${t.cssVarName}')">Copy</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Tab 4: Typography -->
    <div id="tab-typography" class="tab-content" style="display:none;">
      <h2 class="section-title">✍️ Typography System</h2>
      <table class="typo-table">
        <thead>
          <tr>
            <th>Style Name</th>
            <th>Font Size</th>
            <th>Weight</th>
            <th>Line Height</th>
            <th>Letter Spacing</th>
            <th>Live Preview</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(typoGroups).map(([name, props]) => `
            <tr class="token-card" data-search="${name}">
              <td style="font-weight:700; text-transform: capitalize; color:#8b5cf6;">${name}</td>
              <td><code>${props.fontSize || 'N/A'}</code></td>
              <td><code>${props.fontWeight || '400'}</code></td>
              <td><code>${props.lineHeight || 'N/A'}</code></td>
              <td><code>${props.letterSpacing || '0'}</code></td>
              <td>
                <div class="typo-preview" style="
                  font-size: ${props.fontSize || '16px'};
                  font-weight: ${props.fontWeight || '400'};
                  line-height: ${props.lineHeight || 'normal'};
                  letter-spacing: ${props.letterSpacing || 'normal'};
                  font-family: ${props.fontFamily || 'Inter'}, sans-serif;
                ">
                  The quick brown fox jumps over the lazy dog.
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- Tab 5: Effects -->
    <div id="tab-effects" class="tab-content" style="display:none;">
      <h2 class="section-title">✨ Elevation & Effect Shadows</h2>
      <div class="grid">
        ${effects.map(t => `
          <div class="card token-card" data-search="${t.pathStr} ${t.cssVarName}">
            <div class="card-body">
              <div class="shadow-box" style="box-shadow: ${t.resolvedValue};">
                ${t.path[t.path.length - 1]}
              </div>
              <div class="token-name">${t.path[t.path.length - 1]}</div>
              <div class="token-path">${t.resolvedValue}</div>
              <div class="code-row">
                <span>${t.cssVarName}</span>
                <button class="copy-btn" onclick="copyText('${t.cssVarName}')">Copy</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

  </div>

  <div id="toast" class="toast">Copied to clipboard!</div>

  <script>
    function switchTab(tabName) {
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(content => content.style.display = 'none');
      
      event.target.classList.add('active');
      document.getElementById('tab-' + tabName).style.display = 'block';
    }

    function filterTokens() {
      const q = document.getElementById('tokenSearch').value.toLowerCase();
      document.querySelectorAll('.token-card').forEach(card => {
        const text = card.getAttribute('data-search').toLowerCase();
        if (text.includes(q)) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
    }

    function copyText(str) {
      navigator.clipboard.writeText(str).then(() => {
        const toast = document.getElementById('toast');
        toast.innerText = 'Copied "' + str + '" to clipboard!';
        toast.style.display = 'block';
        setTimeout(() => { toast.style.display = 'none'; }, 2500);
      });
    }
  </script>
</body>
</html>
`;
  }

  setDeepObject(obj, pathKeys, leafValue) {
    let curr = obj;
    for (let i = 0; i < pathKeys.length; i++) {
      const key = pathKeys[i];
      if (i === pathKeys.length - 1) {
        curr[key] = leafValue;
      } else {
        if (!curr[key] || typeof curr[key] !== 'object') {
          curr[key] = {};
        }
        curr = curr[key];
      }
    }
  }
}

// Execution Entry Point
function run() {
  console.log('---------------------------------------------------------');
  console.log('🚀 Sentinel Design System Token Converter');
  console.log('---------------------------------------------------------');
  console.log(`Reading design tokens from: ${INPUT_FILE}`);

  if (!fs.existsSync(INPUT_FILE)) {
    console.error(`Error: Design tokens file not found at ${INPUT_FILE}`);
    process.exit(1);
  }

  const rawJson = fs.readFileSync(INPUT_FILE, 'utf-8');
  const parsedJson = JSON.parse(rawJson);

  const converter = new TokenConverter(parsedJson);
  converter.process();

  console.log(`Successfully parsed ${converter.flattenedTokens.length} design tokens.`);

  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  // Generate outputs
  const cssContent = converter.generateCSS();
  const jsContent = converter.generateJS();
  const tsContent = converter.generateTS();
  const scssContent = converter.generateSCSS();
  const jsonContent = converter.generateJSON();
  const htmlContent = converter.generateHTMLDocs();

  fs.writeFileSync(path.join(DIST_DIR, 'tokens.css'), cssContent);
  fs.writeFileSync(path.join(DIST_DIR, 'tokens.js'), jsContent);
  fs.writeFileSync(path.join(DIST_DIR, 'tokens.d.ts'), tsContent);
  fs.writeFileSync(path.join(DIST_DIR, 'tokens.scss'), scssContent);
  fs.writeFileSync(path.join(DIST_DIR, 'tokens.json'), jsonContent);
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), htmlContent);

  console.log('\n✨ Output generated successfully in dist/ directory:');
  console.log(' - dist/tokens.css   (CSS Custom Properties with Primitive vs UI separation)');
  console.log(' - dist/tokens.js    (JS ES Module with usage rules)');
  console.log(' - dist/tokens.d.ts  (TypeScript declarations)');
  console.log(' - dist/tokens.scss  (SCSS variables)');
  console.log(' - dist/tokens.json  (Resolved JSON token tree)');
  console.log(' - dist/index.html   (Interactive Documentation & Visual Token Explorer)');
  console.log('---------------------------------------------------------\n');
}

run();
