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
  primary: '#0F6CBD',
  primarySoft: '#EBF4FC',
  primaryText: '#FFFFFF',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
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
