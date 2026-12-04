import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Mail, MessageCircle, PlaySquare, Send } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { SUPPORT_CHANNELS } from '@/constants/faq';

export default function ProfileSupportScreen() {
  const { colors } = useApp();

  const channels = [
    {
      icon: MessageCircle,
      title: 'Nhóm hỗ trợ Zalo',
      sub: 'Tham gia nhóm cộng đồng chủ trọ Phiếu Trọ',
      url: SUPPORT_CHANNELS.zaloGroup,
    },
    {
      icon: Send,
      title: 'Nhắn tin Facebook Messenger',
      sub: 'm.me/phieutro.quanlynhatro',
      url: SUPPORT_CHANNELS.messenger,
    },
    {
      icon: PlaySquare,
      title: 'Kênh YouTube hướng dẫn',
      sub: 'youtube.com/@PhiếuTrọ',
      url: SUPPORT_CHANNELS.youtube,
    },
    {
      icon: Mail,
      title: 'Email hỗ trợ',
      sub: SUPPORT_CHANNELS.email,
      url: `mailto:${SUPPORT_CHANNELS.email}`,
    },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 20 }}>
        Chúng tôi luôn sẵn sàng hỗ trợ bạn. Chọn kênh liên hệ phù hợp bên dưới:
      </Text>

      {channels.map((ch) => {
        const Icon = ch.icon;
        return (
          <TouchableOpacity
            key={ch.title}
            onPress={() => Linking.openURL(ch.url)}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Icon size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{ch.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>{ch.sub}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconWrap: { width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
