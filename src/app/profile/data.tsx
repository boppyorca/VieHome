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
import * as Clipboard from 'expo-clipboard';
import { Copy, Sparkles, Trash2, Upload } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

export default function ProfileDataScreen() {
  const {
    state,
    colors,
    seedDemoRooms,
    clearAllRooms,
    deleteAccountAndReset,
    exportBackupJson,
    importBackupJson,
  } = useApp();

  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  const handleCopyBackup = async () => {
    const json = exportBackupJson();
    await Clipboard.setStringAsync(json);
    Alert.alert(
      'Đã sao chép bản sao lưu',
      'Toàn bộ dữ liệu nhà trọ, phòng và hoá đơn (JSON) đã được copy vào bộ nhớ tạm.'
    );
  };

  const handleRestoreBackup = async () => {
    const res = await importBackupJson(importText);
    if (!res.ok) {
      Alert.alert('Không khôi phục được', res.error);
      return;
    }
    setImportText('');
    setShowImport(false);
    Alert.alert('Khôi phục thành công', 'Dữ liệu đã được nạp lại đầy đủ.');
  };

  const confirmClearRooms = () => {
    Alert.alert(
      'Xoá hết phòng?',
      'Xoá toàn bộ phòng, kỳ thu và hoá đơn. Tài khoản và STK ngân hàng giữ nguyên. Không thể hoàn tác.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá hết phòng',
          style: 'destructive',
          onPress: () => clearAllRooms(),
        },
      ]
    );
  };

  const confirmResetAll = () => {
    Alert.alert(
      'Xoá vĩnh viễn toàn bộ dữ liệu?',
      'Xoá toàn bộ nhà trọ, phòng, kỳ thu, hoá đơn và thông tin cài đặt trên máy. Không thể hoàn tác.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá vĩnh viễn',
          style: 'destructive',
          onPress: () => deleteAccountAndReset(),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Demo Seed */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Dữ liệu mẫu (20 phòng demo)</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
          Tạo nhanh 2 dãy trọ, 20 phòng, lịch sử các kỳ trước và hoá đơn mẫu để thử nghiệm đầy đủ tính năng.
        </Text>
        <TouchableOpacity
          onPress={() =>
            Alert.alert('Nạp lại 20 phòng demo?', 'Dữ liệu hiện tại sẽ được thay bằng bộ 20 phòng demo.', [
              { text: 'Huỷ', style: 'cancel' },
              { text: 'Tạo 20 phòng demo', onPress: () => seedDemoRooms() },
            ])
          }
          style={[styles.btn, { backgroundColor: colors.primary }]}
        >
          <Sparkles size={16} color="#FFF" />
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>Tạo 20 phòng demo</Text>
        </TouchableOpacity>
      </View>

      {/* JSON Backup / Restore */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Sao lưu & Khôi phục (JSON)</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
          Đang lưu {state.houses.length} nhà · {state.rooms.length} phòng · {state.cycles.length} kỳ hoá đơn trên máy.
        </Text>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            onPress={handleCopyBackup}
            style={[styles.outlineBtn, { flex: 1, borderColor: colors.primary }]}
          >
            <Copy size={15} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13.5 }}>
              Copy JSON sao lưu
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowImport((v) => !v)}
            style={[styles.outlineBtn, { flex: 1, borderColor: colors.border }]}
          >
            <Upload size={15} color={colors.text} />
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13.5 }}>
              Nhập bản sao lưu
            </Text>
          </TouchableOpacity>
        </View>

        {showImport && (
          <View style={{ gap: 8, marginTop: 6 }}>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              multiline
              placeholder="Dán nội dung JSON sao lưu vào đây..."
              placeholderTextColor={colors.textMuted}
              style={[styles.jsonArea, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
            <TouchableOpacity
              onPress={handleRestoreBackup}
              style={[styles.btn, { backgroundColor: colors.success }]}
            >
              <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>
                Xác nhận khôi phục
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Danger Zone */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.dangerSoft }]}>
        <Text style={[styles.title, { color: colors.danger }]}>Vùng nguy hiểm</Text>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          Các thao tác dưới đây không thể hoàn tác.
        </Text>

        <TouchableOpacity
          onPress={confirmClearRooms}
          style={[styles.outlineBtn, { borderColor: colors.danger }]}
        >
          <Trash2 size={15} color={colors.danger} />
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 14 }}>
            Xoá hết phòng ({state.rooms.length} phòng)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={confirmResetAll}
          style={[styles.btn, { backgroundColor: colors.danger }]}
        >
          <Trash2 size={15} color="#FFF" />
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>
            Đặt lại toàn bộ ứng dụng
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 10,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  jsonArea: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 12.5,
    textAlignVertical: 'top',
  },
});
