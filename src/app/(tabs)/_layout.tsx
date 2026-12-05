import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { DoorOpen, FileSpreadsheet, Gauge, UserCircle2 } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { isCycleMeterComplete } from '@/utils/pricing';
import { SyncStatusBanner } from '@/components/pt/SyncStatusBanner';

export default function TabsLayout() {
  const { state, colors } = useApp();

  const { pendingMeterCount, unsentInvoiceCount } = useMemo(() => {
    const roomMap = new Map(state.rooms.map((r) => [r.id, r]));
    let pendingMeter = 0;
    let unsent = 0;
    for (const c of state.cycles) {
      if (c.status !== 'open') continue;
      const room = roomMap.get(c.roomId);
      if (!room || room.status !== 'occupied') continue;
      const complete = isCycleMeterComplete(c, room, state.account);
      if (!complete) {
        pendingMeter++;
      } else if (!c.invoiceSent) {
        unsent++;
      }
    }
    return { pendingMeterCount: pendingMeter, unsentInvoiceCount: unsent };
  }, [state.account, state.cycles, state.rooms]);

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
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
      }}
    >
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
