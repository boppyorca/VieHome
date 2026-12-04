import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';

export default function ProfileFeedbackScreen() {
  const { colors, submitFeedback } = useApp();
  const router = useRouter();

  const [topic, setTopic] = useState<'bug' | 'feature' | 'other'>('feature');
  const [content, setContent] = useState('');

  const handleSend = async () => {
    if (!content.trim()) {
      Alert.alert('Thiếu nội dung', 'Nhập nội dung góp ý trước khi gửi.');
      return;
    }
    await submitFeedback(topic, content);
    Alert.alert('Cảm ơn bạn đã gửi góp ý!', 'Ý kiến của bạn giúp Phiếu Trọ ngày càng tốt hơn.');
    router.back();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.textSecondary, fontSize: 13.5 }}>
        Chọn chủ đề và chia sẻ đề xuất hoặc vấn đề bạn gặp phải:
      </Text>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(
          [
            ['feature', 'Đề xuất tính năng'],
            ['bug', 'Báo lỗi'],
            ['other', 'Khác'],
          ] as const
        ).map(([k, lbl]) => {
          const active = topic === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setTopic(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFF' : colors.text,
                  fontSize: 13,
                  fontWeight: '700',
                }}
              >
                {lbl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={2000}
          placeholder="Mô tả chi tiết ý kiến hoặc lỗi bạn gặp phải…"
          placeholderTextColor={colors.textMuted}
          style={[styles.textarea, { color: colors.text }]}
        />
        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: 'right' }}>
          {content.length}/2.000 ký tự
        </Text>
      </View>

      <TouchableOpacity onPress={handleSend} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>Gửi góp ý</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  textarea: { minHeight: 150, fontSize: 15, textAlignVertical: 'top' },
  sendBtn: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
});
