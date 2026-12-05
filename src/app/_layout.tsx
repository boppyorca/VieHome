import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/context/AuthContext';
import { AppProvider, useApp } from '@/context/AppContext';

function RootNavigator() {
  const { isReady, colors } = useApp();

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="setup" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="quick-guide" options={{ title: 'Hướng dẫn nhanh' }} />
        <Stack.Screen name="room/new" options={{ title: 'Thêm phòng mới' }} />
        <Stack.Screen name="room/[id]" options={{ title: 'Chi tiết phòng' }} />
        <Stack.Screen name="room/[id]/edit" options={{ title: 'Sửa phòng' }} />
        <Stack.Screen name="room/[id]/relet" options={{ title: 'Cho thuê phòng' }} />
        <Stack.Screen name="collect/[roomId]" options={{ title: 'Chốt chỉ số điện nước' }} />
        <Stack.Screen name="collect/walk" options={{ title: 'Đi chốt số lần lượt' }} />
        <Stack.Screen name="collect/revenue" options={{ title: 'Báo cáo doanh thu' }} />
        <Stack.Screen name="invoice/[cycleId]" options={{ title: 'Chi tiết hoá đơn' }} />
        <Stack.Screen name="houses/index" options={{ title: 'Quản lý nhà trọ' }} />
        <Stack.Screen name="houses/new" options={{ title: 'Thêm nhà trọ' }} />
        <Stack.Screen name="houses/[id]" options={{ title: 'Chi tiết nhà trọ' }} />
        <Stack.Screen name="profile/bank" options={{ title: 'Số tài khoản nhận tiền' }} />
        <Stack.Screen name="profile/pricing" options={{ title: 'Giá điện nước mặc định' }} />
        <Stack.Screen name="profile/notifications" options={{ title: 'Thông báo nhắc lịch' }} />
        <Stack.Screen name="profile/transfer" options={{ title: 'Chuyển phòng sang nhà khác' }} />
        <Stack.Screen name="profile/data" options={{ title: 'Dữ liệu & Sao lưu' }} />
        <Stack.Screen name="profile/faq" options={{ title: 'Câu hỏi thường gặp' }} />
        <Stack.Screen name="profile/support" options={{ title: 'Liên hệ hỗ trợ' }} />
        <Stack.Screen name="profile/feedback" options={{ title: 'Gửi góp ý & Báo lỗi' }} />
        <Stack.Screen name="profile/about" options={{ title: 'Giới thiệu Viehome' }} />
        <Stack.Screen name="profile/auth" options={{ title: 'Tài khoản Cloud' }} />
        <Stack.Screen name="p/[token]" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppProvider>
        <RootNavigator />
      </AppProvider>
    </AuthProvider>
  );
}
