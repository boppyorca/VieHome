import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { BRAND } from '@/constants/theme';

interface ViehomeLogoProps {
  size?: number;
  color?: string;
  accentCutout?: string;
}

/**
 * Viehome brand mark: rounded modern house silhouette with 2x2 room windows
 * and a subtle door/ledger base, designed for high contrast on dark or light surfaces.
 */
export function ViehomeLogo({
  size = 84,
  color = BRAND.white,
  accentCutout = BRAND.navy,
}: ViehomeLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" fill="none">
      {/* Main rounded house body + pitched roof */}
      <Path
        d="M44.2 13.4C46.4 11.5 49.6 11.5 51.8 13.4L81.8 39.2C83.8 40.9 85 43.4 85 46V74C85 79.5 80.5 84 75 84H21C15.5 84 11 79.5 11 74V46C11 43.4 12.2 40.9 14.2 39.2L44.2 13.4Z"
        fill={color}
      />
      {/* 2x2 room windows symbolizing multi-room boarding house */}
      <Rect x="32" y="39" width="13" height="13" rx="3.5" fill={accentCutout} />
      <Rect x="51" y="39" width="13" height="13" rx="3.5" fill={accentCutout} />
      {/* Bottom ledger / doorway pill */}
      <Rect x="32" y="58" width="32" height="12" rx="4" fill={accentCutout} />
    </Svg>
  );
}
