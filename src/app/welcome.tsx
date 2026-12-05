import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { ViehomeLogo } from '@/components/pt/ViehomeLogo';
import { BRAND, FONT_DISPLAY, SPACE, TRACKING, TYPE, WEIGHT } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

interface WelcomeScreenProps {
  autoRedirect?: boolean;
}

export function WelcomeScreen({ autoRedirect = false }: WelcomeScreenProps) {
  const router = useRouter();
  const { state } = useApp();
  const reducedMotion = useReducedMotion();

  const logoOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const logoScale = useSharedValue(reducedMotion ? 1 : 0.92);
  const footerOpacity = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) return;
    logoOpacity.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.2)) });
    footerOpacity.value = withDelay(
      180,
      withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })
    );
  }, [footerOpacity, logoOpacity, logoScale, reducedMotion]);

  useEffect(() => {
    if (!autoRedirect) return;
    const timer = setTimeout(() => {
      if (!state.account.hasCompletedSetup) {
        router.replace('/setup');
      } else {
        router.replace('/(tabs)/home');
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [autoRedirect, router, state.account.hasCompletedSetup]);

  const centerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const footerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
  }));

  const handleTap = () => {
    if (!autoRedirect) return;
    if (!state.account.hasCompletedSetup) {
      router.replace('/setup');
    } else {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <Pressable style={styles.root} onPress={handleTap}>
      <StatusBar style="light" />

      {/* Top-right subtle organic curved accent matching reference */}
      <View style={styles.topRightAccent} pointerEvents="none">
        <Svg width={240} height={240} viewBox="0 0 240 240" fill="none">
          <Path
            d="M42 0C48 92 108 168 240 194V0H42Z"
            fill={BRAND.navyMist}
            opacity={0.72}
          />
          <Path
            d="M112 0C124 64 172 118 240 138V0H112Z"
            fill={BRAND.navy}
            opacity={0.55}
          />
        </Svg>
      </View>

      {/* Center Logo + Brand Title */}
      <Animated.View style={[styles.centerBlock, centerAnimatedStyle]}>
        <ViehomeLogo size={88} color={BRAND.white} accentCutout={BRAND.navy} />
        <Text style={styles.brandTitle}>Viehome</Text>
      </Animated.View>

      {/* Bottom Attribution */}
      <Animated.View style={[styles.footerBlock, footerAnimatedStyle]}>
        <Text style={styles.footerPrefix}>
          by <Text style={styles.footerAuthor}>HoNguyen</Text>
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function WelcomeRoute() {
  return <WelcomeScreen autoRedirect={false} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BRAND.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightAccent: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.lg,
  },
  brandTitle: {
    color: BRAND.white,
    fontSize: TYPE.display,
    fontWeight: WEIGHT.heavy,
    letterSpacing: TRACKING.snug,
    fontFamily: FONT_DISPLAY,
  },
  footerBlock: {
    position: 'absolute',
    bottom: SPACE.giant,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  footerPrefix: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: TYPE.body,
    fontWeight: WEIGHT.regular,
  },
  footerAuthor: {
    color: BRAND.white,
    fontSize: TYPE.headline,
    fontWeight: WEIGHT.bold,
    letterSpacing: 0.2,
  },
});
