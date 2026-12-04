import React from 'react';
import { Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { RoomFormView } from '@/components/pt/RoomFormView';

export default function EditRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, colors, updateRoom } = useApp();
  const router = useRouter();

  const room = state.rooms.find((r) => r.id === id);

  if (!room) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textMuted }}>Không tìm thấy phòng.</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: `Sửa ${room.roomCode}` }} />
      <RoomFormView
        initialRoom={room}
        submitLabel="Lưu cập nhật phòng"
        onSubmit={async (input) => {
          const res = await updateRoom(room.id, input);
          if (res.ok) {
            router.back();
          }
          return res;
        }}
      />
    </>
  );
}
