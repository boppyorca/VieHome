import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { FAQ_ITEMS } from '@/constants/faq';

export default function FaqScreen() {
  const { colors } = useApp();
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Search size={17} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Tìm câu hỏi…"
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <X size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {filtered.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>
            Không có câu hỏi khớp
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Thử từ khoá khác hoặc mở mục Liên hệ hỗ trợ.
          </Text>
        </View>
      ) : (
        filtered.map((item) => {
          const open = expandedId === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setExpandedId(open ? null : item.id)}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.qRow}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14.5, flex: 1 }}>
                  {item.question}
                </Text>
                {open ? (
                  <ChevronUp size={18} color={colors.primary} />
                ) : (
                  <ChevronDown size={18} color={colors.textMuted} />
                )}
              </View>
              {open && (
                <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20, marginTop: 8 }}>
                  {item.answer}
                </Text>
              )}
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, paddingBottom: 48 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 4,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emptyBox: { borderRadius: 14, borderWidth: 1, padding: 24, alignItems: 'center', gap: 4 },
});
