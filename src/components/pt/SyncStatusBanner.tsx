import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertTriangle, CloudUpload, RefreshCw, Trash2, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { summarizeOutbox } from '@/utils/outboxQueue';
import type { OutboxOpType } from '@/types/models';

const OP_LABELS: Record<OutboxOpType, string> = {
  upsert_profile: 'Cập nhật cài đặt chủ trọ',
  upsert_house: 'Lưu thông tin nhà trọ',
  delete_house: 'Xoá nhà trọ',
  upsert_room: 'Lưu thông tin phòng',
  delete_room: 'Xoá phòng',
  upsert_cycle: 'Cập nhật kỳ hoá đơn / chỉ số',
  open_next_cycle: 'Mở kỳ hoá đơn tiếp theo',
  batch_open_next_cycles: 'Mở kỳ mới hàng loạt',
  add_payment_entry: 'Ghi nhận thanh toán',
  assign_unmatched_transfer: 'Gán giao dịch chuyển khoản',
  dismiss_unmatched_transfer: 'Ẩn giao dịch chuyển khoản',
};

export function SyncStatusBanner() {
  const {
    colors,
    outbox,
    flushOutbox,
    retryOutboxMutation,
    retryAllRejected,
    discardOutboxMutation,
  } = useApp();
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  if (!user) return null;

  const { pendingCount, syncingCount, rejectedCount } = summarizeOutbox(outbox);
  const totalQueued = pendingCount + syncingCount;

  if (rejectedCount === 0 && totalQueued === 0) {
    return null;
  }

  const isWarning = rejectedCount > 0;

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setModalOpen(true)}
        style={[
          styles.banner,
          {
            backgroundColor: isWarning ? '#FEF3C7' : '#DBEAFE',
            borderBottomColor: isWarning ? '#F59E0B' : '#93C5FD',
          },
        ]}
      >
        {isWarning ? (
          <AlertTriangle size={16} color="#B45309" />
        ) : (
          <CloudUpload size={16} color="#1D4ED8" />
        )}
        <Text
          style={[
            styles.bannerText,
            { color: isWarning ? '#92400E' : '#1E40AF' },
          ]}
        >
          {isWarning
            ? `${rejectedCount} thay đổi cần kiểm tra · Bấm để xem`
            : `Đang chờ đồng bộ ${totalQueued} thay đổi`}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Hàng đợi đồng bộ ({outbox.length})
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
              {outbox.map((item) => {
                const rejected = item.status === 'rejected';
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: rejected ? '#FFFBEB' : colors.bg,
                        borderColor: rejected ? '#FCD34D' : colors.border,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontWeight: '700', color: colors.text, fontSize: 14 }}>
                        {OP_LABELS[item.opType]}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: rejected ? '#B45309' : '#1D4ED8',
                        }}
                      >
                        {rejected ? 'Cần kiểm tra' : item.status === 'syncing' ? 'Đang gửi' : 'Chờ gửi'}
                      </Text>
                    </View>
                    {item.lastError ? (
                      <Text style={{ color: '#B91C1C', fontSize: 12, marginTop: 4 }}>
                        Lỗi: {item.lastError}
                      </Text>
                    ) : null}
                    <View style={styles.itemActions}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { borderColor: colors.border }]}
                        onPress={() => void retryOutboxMutation(item.id)}
                      >
                        <RefreshCw size={14} color={colors.primary} />
                        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                          Thử lại
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, { borderColor: '#FCA5A5' }]}
                        onPress={() => void discardOutboxMutation(item.id)}
                      >
                        <Trash2 size={14} color="#DC2626" />
                        <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '600' }}>
                          Bỏ qua
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              {rejectedCount > 0 ? (
                <TouchableOpacity
                  style={[styles.footerBtn, { backgroundColor: colors.primary }]}
                  onPress={() => void retryAllRejected()}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Thử lại tất cả</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.footerBtn, { backgroundColor: colors.primary }]}
                  onPress={() => void flushOutbox()}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Đồng bộ ngay</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },
  bannerText: { fontSize: 13, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '80%',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 16, fontWeight: '700' },
  modalList: { padding: 16 },
  itemCard: { borderRadius: 12, borderWidth: 1, padding: 12 },
  itemActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  modalFooter: { padding: 14, borderTopWidth: 1 },
  footerBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
});
