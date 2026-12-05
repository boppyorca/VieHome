import { useColorScheme } from 'react-native';
import { ThemePreference } from '@/types/models';

export interface AppPalette {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceSecondary: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  /** Brand fill for primary pills / hero surfaces (navy in light, inverted in dark). */
  brand: string;
  /** Text & icons placed on `brand`. */
  onBrand: string;
  /** Secondary brand color (ocean) for links, logo, outline-button text. */
  brandAccent: string;
  brandSoft: string;
  /** Modal / sheet backdrop. */
  overlay: string;
  /** Text input field background. */
  inputBg: string;
  /** Placeholder text inside inputs. */
  textPlaceholder: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
}

export const LIGHT_PALETTE: AppPalette = {
  isDark: false,
  bg: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceSecondary: '#EEF2F6',
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  border: '#E2E8F0',
  primary: '#184A78',
  primarySoft: '#E6EEF7',
  primaryText: '#FFFFFF',
  brand: '#151733',
  onBrand: '#FFFFFF',
  brandAccent: '#184A78',
  brandSoft: '#EEF2F8',
  overlay: 'rgba(21, 23, 51, 0.45)',
  inputBg: '#F8FAFC',
  textPlaceholder: '#7C8BA1',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
};

export const DARK_PALETTE: AppPalette = {
  isDark: true,
  bg: '#0D1117',
  surface: '#161B22',
  surfaceSecondary: '#21262D',
  text: '#F0F6FC',
  textSecondary: '#C9D1D9',
  textMuted: '#8B949E',
  border: '#30363D',
  primary: '#2F81F7',
  primarySoft: '#17283D',
  primaryText: '#FFFFFF',
  brand: '#C9D3F2',
  onBrand: '#151733',
  brandAccent: '#6FA8E8',
  brandSoft: '#19233D',
  overlay: 'rgba(0, 0, 0, 0.6)',
  inputBg: '#0D1117',
  textPlaceholder: '#6E7681',
  success: '#2EA043',
  successSoft: '#1A3D2A',
  warning: '#D29922',
  warningSoft: '#342A14',
  danger: '#F85149',
  dangerSoft: '#3D1A1F',
  info: '#58A6FF',
  infoSoft: '#1A2A3D',
};

export function resolvePalette(
  themePref: ThemePreference,
  systemScheme: 'light' | 'dark' | null | undefined
): AppPalette {
  const effective =
    themePref === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themePref;
  return effective === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}

export function useResolvedSystemScheme(): 'light' | 'dark' {
  const scheme = useColorScheme();
  return scheme === 'dark' ? 'dark' : 'light';
}
