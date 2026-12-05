import React, { useEffect } from 'react';
import { Pressable, Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { ViehomeLogo } from '@/components/pt/ViehomeLogo';
import { useApp } from '@/context/AppContext';

interface WelcomeScreenProps {
  autoRedirect?: boolean;
}

export function WelcomeScreen({ autoRedirect = false }: WelcomeScreenProps) {
  const router = useRouter();
  const { state } = useApp();

  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.92);
  const footerOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.2)) });
    footerOpacity.value = withDelay(
      180,
      withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })
    );
  }, [footerOpacity, logoOpacity, logoScale]);

  useEffect(() => {
    if (!autoRedirect) return;
    const timer = setTimeout(() => {
      if (!state.account.hasCompletedSetup) {
        router.replace('/setup');
      } else {
        router.replace('/(tabs)/rooms');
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
      router.replace('/(tabs)/rooms');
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
            fill="#193352"
            opacity={0.72}
          />
          <Path
            d="M112 0C124 64 172 118 240 138V0H112Z"
            fill="#151733"
            opacity={0.55}
          />
        </Svg>
      </View>

      {/* Center Logo + Brand Title */}
      <Animated.View style={[styles.centerBlock, centerAnimatedStyle]}>
        <ViehomeLogo size={88} color="#FFFFFF" accentCutout="#151733" />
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
    backgroundColor: '#151733',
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
    gap: 18,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.4,
    fontFamily: Platform.select({
      ios: 'Georgia',
      android: 'serif',
      web: 'Georgia, Cambria, "Times New Roman", serif',
    }),
  },
  footerBlock: {
    position: 'absolute',
    bottom: 48,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  footerPrefix: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 15,
    fontWeight: '400',
  },
  footerAuthor: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
