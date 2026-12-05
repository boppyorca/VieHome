import { Platform } from 'react-native';

/**
 * Viehome design tokens (non-color). Colors live in `@/constants/colors` (`AppPalette`).
 *
 * Rule: screens and components never hard-code font sizes, radii, or control heights —
 * pick a token from here. If a value is missing, add it here first (see docs/ui/checklist-ui.md, group A).
 */

/** Fixed brand colors for brand-only surfaces (Welcome splash, logo). Themed UI uses `colors.brand*`. */
export const BRAND = {
  navy: '#151733',
  ocean: '#184A78',
  /** Decorative curve on the Welcome splash. */
  navyMist: '#193352',
  white: '#FFFFFF',
} as const;

/** Display serif for wordmark, screen titles and sheet titles. Body text uses the system font. */
export const FONT_DISPLAY = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, Cambria, "Times New Roman", serif',
  default: undefined,
});

/** Type scale (px). Only these sizes are allowed. */
export const TYPE = {
  caption: 12,
  footnote: 13,
  body: 15,
  headline: 17,
  title: 20,
  largeTitle: 28,
  display: 34,
  wordmark: 40,
} as const;

export const WEIGHT = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

/** Corner radius scale. */
export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/** Spacing scale (4-pt grid). */
export const SPACE = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  xxxl: 32,
  huge: 40,
  giant: 48,
} as const;

/** Control sizes. Every tappable target must be at least `minTouch`. */
export const CONTROL = {
  minTouch: 44,
  input: 50,
  button: 54,
  /** Max content width for centered forms on tablet / web. */
  formMaxWidth: 440,
  sheetMaxWidth: 480,
} as const;

/** Motion durations (ms). Respect Reduce Motion where animation is decorative. */
export const MOTION = {
  fast: 150,
  base: 250,
  slow: 420,
} as const;

/** Uppercase button labels get slight tracking. */
export const TRACKING = {
  tight: -0.6,
  snug: -0.4,
  normal: 0,
  button: 0.7,
} as const;
