import { Platform } from 'react-native';
import * as XLSX from 'xlsx';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { House, Room, RoomCycle } from '@/types/models';

export interface RevenueExportRow {
  Tháng: string;
  'Nhà trọ': string;
  Phòng: string;
  'Khách thuê': string;
  'Tiền phòng (đ)': number;
  'Tiền điện (đ)': number;
  'Tiền nước (đ)': number;
  'Phụ phí (đ)': number;
  'Nợ kỳ trước (đ)': number;
  'Giảm giá (đ)': number;
  'Tổng phải thu (đ)': number;
  'Đã thu (đ)': number;
  'Còn thiếu (đ)': number;
  'Trạng thái': string;
}

/**
 * Build and share/download Excel (.xlsx) revenue report matching Phiếu Trọ's `buildRevenueXlsx`.
 */
export async function exportRevenueXlsx(params: {
  selectedMonths: string[];
  houses: House[];
  rooms: Room[];
  cycles: RoomCycle[];
}): Promise<void> {
  const { selectedMonths, houses, rooms, cycles } = params;
  const houseMap = new Map(houses.map((h) => [h.id, h.name]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const filtered = cycles
    .filter((c) => selectedMonths.includes(c.cycleMonth))
    .sort((a, b) => {
      if (a.cycleMonth !== b.cycleMonth) return b.cycleMonth.localeCompare(a.cycleMonth);
      const rA = roomMap.get(a.roomId)?.roomCode ?? '';
      const rB = roomMap.get(b.roomId)?.roomCode ?? '';
      return rA.localeCompare(rB);
    });

  const detailRows: RevenueExportRow[] = filtered.map((c) => {
    const room = roomMap.get(c.roomId);
    const houseName = room?.houseId ? houseMap.get(room.houseId) ?? 'Chưa gán nhà' : 'Chưa gán nhà';
    const remaining = Math.max(0, c.totalAmount - c.paidAmount);
    const statusLabel =
      c.totalAmount > 0 && remaining === 0
        ? 'Đã thu đủ'
        : c.paidAmount > 0
        ? 'Đóng 1 phần'
        : 'Chưa thu';

    return {
      Tháng: c.cycleLabel,
      'Nhà trọ': houseName,
      Phòng: room?.roomCode ?? c.roomId,
      'Khách thuê': c.tenantName || '—',
      'Tiền phòng (đ)': c.rent,
      'Tiền điện (đ)': c.electricCost,
      'Tiền nước (đ)': c.waterCost,
      'Phụ phí (đ)': c.extraFeesTotal,
      'Nợ kỳ trước (đ)': c.priorDebt,
      'Giảm giá (đ)': c.discount,
      'Tổng phải thu (đ)': c.totalAmount,
      'Đã thu (đ)': c.paidAmount,
      'Còn thiếu (đ)': remaining,
      'Trạng thái': statusLabel,
    };
  });

  // Summary by month
  const summaryRows = selectedMonths.map((month) => {
    const monthCycles = filtered.filter((c) => c.cycleMonth === month);
    const totalBilled = monthCycles.reduce((s, c) => s + c.totalAmount, 0);
    const totalPaid = monthCycles.reduce((s, c) => s + c.paidAmount, 0);
    return {
      Tháng: month,
      'Số hoá đơn': monthCycles.length,
      'Tổng phải thu (đ)': totalBilled,
      'Đã thu (đ)': totalPaid,
      'Còn thiếu (đ)': Math.max(0, totalBilled - totalPaid),
    };
  });

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(
    summaryRows.length > 0
      ? summaryRows
      : [{ Tháng: '—', 'Số hoá đơn': 0, 'Tổng phải thu (đ)': 0, 'Đã thu (đ)': 0, 'Còn thiếu (đ)': 0 }]
  );
  const wsDetail = XLSX.utils.json_to_sheet(
    detailRows.length > 0
      ? detailRows
      : [
          {
            Tháng: '—',
            'Nhà trọ': '—',
            Phòng: '—',
            'Khách thuê': '—',
            'Tiền phòng (đ)': 0,
            'Tiền điện (đ)': 0,
            'Tiền nước (đ)': 0,
            'Phụ phí (đ)': 0,
            'Nợ kỳ trước (đ)': 0,
            'Giảm giá (đ)': 0,
            'Tổng phải thu (đ)': 0,
            'Đã thu (đ)': 0,
            'Còn thiếu (đ)': 0,
            'Trạng thái': '—',
          },
        ]
  );

  XLSX.utils.book_append_sheet(wb, wsSummary, 'TongHopThang');
  XLSX.utils.book_append_sheet(wb, wsDetail, 'ChiTietPhong');

  const fileName = `BaoCao_PhieuTro_${new Date().toISOString().slice(0, 10)}.xlsx`;

  if (Platform.OS === 'web') {
    XLSX.writeFile(wb, fileName);
    return;
  }

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  const outFile = new File(Paths.cache, fileName);
  outFile.write(base64, { encoding: 'base64' });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(outFile.uri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Chia sẻ báo cáo doanh thu (.xlsx)',
      UTI: 'org.openxmlformats.spreadsheetml.sheet',
    });
  }
}
