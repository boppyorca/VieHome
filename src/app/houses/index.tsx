import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArchiveRestore, Building2, ChevronRight, Plus } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

export default function HousesScreen() {
  const { state, colors, restoreHouse } = useApp();
  const router = useRouter();

  const activeHouses = state.houses.filter((h) => !h.archived);
  const archivedHouses = state.houses.filter((h) => h.archived);

  const countRooms = (houseId: string) =>
    state.rooms.filter((r) => r.houseId === houseId && r.status !== 'archived').length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <TouchableOpacity
        onPress={() => router.push('/houses/new')}
        style={[styles.addBtn, { backgroundColor: colors.primary }]}
      >
        <Plus size={18} color="#FFF" />
        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>Thêm nhà trọ / dãy trọ</Text>
      </TouchableOpacity>

      {activeHouses.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>
            Chưa có nhà trọ nào
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13.5, textAlign: 'center' }}>
            Thêm nhà trọ để tách phòng và cài đặt tài khoản ngân hàng riêng theo từng dãy.
          </Text>
        </View>
      ) : (
        activeHouses.map((h) => (
          <TouchableOpacity
            key={h.id}
            onPress={() => router.push(`/houses/${h.id}`)}
            style={[styles.houseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
              <Building2 size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{h.name}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                {countRooms(h.id)} phòng{h.address ? ` · ${h.address}` : ''}
              </Text>
              {h.useCustomBank && Boolean(h.bankOverride.bankAccountNumber) && (
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600', marginTop: 3 }}>
                  Dùng STK riêng: {h.bankOverride.bankAccountNumber}
                </Text>
              )}
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))
      )}

      {archivedHouses.length > 0 && (
        <View style={{ gap: 10, marginTop: 12 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 12.5, fontWeight: '800' }}>
            ĐÃ LƯU TRỮ ({archivedHouses.length})
          </Text>
          {archivedHouses.map((h) => (
            <View
              key={h.id}
              style={[styles.houseCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: 0.85 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{h.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>Đã lưu trữ</Text>
              </View>
              <TouchableOpacity
                onPress={() => restoreHouse(h.id)}
                style={[styles.restoreBtn, { borderColor: colors.primary }]}
              >
                <ArchiveRestore size={15} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                  Khôi phục
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
  },
  houseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconBox: { width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  restoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
});
