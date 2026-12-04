import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { RoomFormView } from '@/components/pt/RoomFormView';

export default function NewRoomScreen() {
  const { addRoom } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ houseId?: string }>();

  return (
    <RoomFormView
      defaultHouseId={params.houseId ?? null}
      submitLabel="Lưu phòng"
      onSubmit={async (input) => {
        const res = await addRoom(input);
        if (res.ok && res.room) {
          router.replace(`/room/${res.room.id}`);
        }
        return res;
      }}
    />
  );
}
