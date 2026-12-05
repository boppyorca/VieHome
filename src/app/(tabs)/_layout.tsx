import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { DoorOpen, FileSpreadsheet, Gauge, Home, UserCircle2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { computeHomeCycleSummary } from '@/utils/cycleSummary';
import { SyncStatusBanner } from '@/components/pt/SyncStatusBanner';

export default function TabsLayout() {
  const { state, colors } = useApp();
  const insets = useSafeAreaInsets();

  const { pendingMeterCount, unsentInvoiceCount } = useMemo(
    () => computeHomeCycleSummary({ state, selectedHouseId: 'all' }),
    [state]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SyncStatusBanner />
      <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 18 },
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 56 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.brandAccent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Tổng quan',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="rooms"
        options={{
          title: 'Phòng',
          tabBarIcon: ({ color, size }) => <DoorOpen color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="collect"
        options={{
          title: 'Chốt & Thu',
          tabBarBadge: pendingMeterCount > 0 ? pendingMeterCount : undefined,
          tabBarIcon: ({ color, size }) => <Gauge color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="invoices"
        options={{
          title: 'Hoá đơn',
          tabBarBadge: unsentInvoiceCount > 0 ? unsentInvoiceCount : undefined,
          tabBarIcon: ({ color, size }) => <FileSpreadsheet color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color, size }) => <UserCircle2 color={color} size={size} />,
        }}
      />
      </Tabs>
    </View>
  );
}
