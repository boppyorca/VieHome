import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Search, X } from 'lucide-react-native';
import { VIET_BANKS, VietBank } from '@/constants/banks';
import { useApp } from '@/context/AppContext';

interface Props {
  visible: boolean;
  selectedBin: string;
  onSelect: (bank: VietBank) => void;
  onClose: () => void;
}

export function BankPickerModal({ visible, selectedBin, onSelect, onClose }: Props) {
  const { colors } = useApp();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return VIET_BANKS;
    return VIET_BANKS.filter(
      (b) =>
        b.shortName.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.bin.includes(q)
    );
  }, [query]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Chọn ngân hàng nhận tiền</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.surface }]}>
          <View
            style={[
              styles.searchInputWrap,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <Search size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Tìm tên ngân hàng, mã viết tắt hoặc BIN..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.bin}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={{ color: colors.textMuted, fontSize: 14 }}>Không thấy ngân hàng phù hợp</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isSelected = item.bin === selectedBin;
            return (
              <TouchableOpacity
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
                style={[
                  styles.bankRow,
                  {
                    backgroundColor: isSelected ? colors.primarySoft : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.bankTopLine}>
                    <Text style={[styles.shortName, { color: colors.text }]}>{item.shortName}</Text>
                    <View style={[styles.binBadge, { backgroundColor: colors.surfaceSecondary }]}>
                      <Text style={[styles.binText, { color: colors.textSecondary }]}>
                        BIN {item.bin}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.fullName, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>
                {isSelected && <Check size={20} color={colors.primary} />}
              </TouchableOpacity>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 4 },
  searchBox: { paddingHorizontal: 16, paddingVertical: 10 },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  listContent: { padding: 16, gap: 8 },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  bankTopLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  shortName: { fontSize: 15, fontWeight: '700' },
  binBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  binText: { fontSize: 11, fontWeight: '600' },
  fullName: { fontSize: 13 },
  emptyWrap: { paddingVertical: 40, alignItems: 'center' },
});
