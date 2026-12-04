import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '@/context/AppContext';

export default function ProfileTransferScreen() {
  const { state, colors, transferRoomToHouse } = useApp();

  const activeHouses = state.houses.filter((h) => !h.archived);
  const activeRooms = state.rooms.filter((r) => r.status !== 'archived');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
        Chỉ gán lại nhà trọ cho phòng — toàn bộ kỳ thu hiện tại và lịch sử hoá đơn được giữ nguyên.
      </Text>

      {activeRooms.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.textMuted }}>Chưa có phòng nào để chuyển.</Text>
        </View>
      ) : (
        activeRooms.map((room) => (
          <View
            key={room.id}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15.5 }}>
              Phòng {room.roomCode} {room.tenantName ? `· ${room.tenantName}` : '(Trống)'}
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {activeHouses.map((h) => {
                const selected = room.houseId === h.id;
                return (
                  <TouchableOpacity
                    key={h.id}
                    onPress={() => transferRoomToHouse(room.id, h.id)}
                    style={[
                      styles.houseChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surfaceSecondary,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? '#FFF' : colors.text,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      {h.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  houseChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
});
