/**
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
