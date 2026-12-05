import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Search, Sparkles, Users, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { HouseFilterBar } from '@/components/pt/HouseFilterBar';
import { formatVnd, getContractStatus } from '@/utils/format';
import { isCycleMeterComplete } from '@/utils/pricing';
import { Room } from '@/types/models';

type RoomFilter = 'all' | 'occupied' | 'vacant' | 'expiring' | 'expired';

function isRoomFilter(val: string | undefined): val is RoomFilter {
  return val === 'all' || val === 'occupied' || val === 'vacant' || val === 'expiring' || val === 'expired';
}

export default function RoomsScreen() {
  const { state, colors, selectedHouseId, seedDemoRooms } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RoomFilter>(
    isRoomFilter(params.filter) ? params.filter : 'all'
  );
  const [lastParamFilter, setLastParamFilter] = useState<string | undefined>(params.filter);
  if (params.filter !== lastParamFilter) {
    setLastParamFilter(params.filter);
    if (isRoomFilter(params.filter)) {
      setFilter(params.filter);
    }
  }

  const openCycleMap = useMemo(() => {
    const map = new Map<string, (typeof state.cycles)[number]>();
    for (const c of state.cycles) {
      if (c.status === 'open') map.set(c.roomId, c);
    }
    return map;
  }, [state.cycles]);

  const houseMap = useMemo(
    () => new Map(state.houses.map((h) => [h.id, h.name])),
    [state.houses]
  );

  const visibleRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.rooms
      .filter((r) => {
        if (r.status === 'archived') return false;
        if (selectedHouseId === 'unassigned' && r.houseId !== null) return false;
        if (
          selectedHouseId !== 'all' &&
          selectedHouseId !== 'unassigned' &&
          r.houseId !== selectedHouseId
        ) {
          return false;
        }
        if (filter === 'occupied' && r.status !== 'occupied') return false;
        if (filter === 'vacant' && r.status !== 'vacant') return false;
        if (filter === 'expiring') {
          if (r.status !== 'occupied') return false;
          if (getContractStatus(r.contractUntil).status !== 'expiring_soon') return false;
        }
        if (filter === 'expired') {
          if (r.status !== 'occupied') return false;
          if (getContractStatus(r.contractUntil).status !== 'expired') return false;
        }
        if (q) {
          const codeMatch = r.roomCode.toLowerCase().includes(q);
          const tenantMatch = r.tenantName.toLowerCase().includes(q);
          const phoneMatch = r.tenantPhone.includes(q);
          if (!codeMatch && !tenantMatch && !phoneMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.floor !== b.floor) return a.floor - b.floor;
        return a.roomCode.localeCompare(b.roomCode);
      });
  }, [filter, query, selectedHouseId, state.rooms]);

  const groupedByFloor = useMemo(() => {
    const groups = new Map<number, Room[]>();
    for (const r of visibleRooms) {
      const list = groups.get(r.floor) ?? [];
      list.push(r);
      groups.set(r.floor, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [visibleRooms]);

  const activeTotalCount = state.rooms.filter((r) => r.status !== 'archived').length;
  const occupiedCount = state.rooms.filter((r) => r.status === 'occupied').length;
  const vacantCount = state.rooms.filter((r) => r.status === 'vacant').length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HouseFilterBar />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Summary strip */}
        <View style={styles.summaryStrip}>
          <View style={[styles.statPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statNum, { color: colors.text }]}>{activeTotalCount}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Tổng phòng</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statNum, { color: colors.success }]}>{occupiedCount}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Đang thuê</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statNum, { color: colors.warning }]}>{vacantCount}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Phòng trống</Text>
          </View>
        </View>

        {/* Search & Filter */}
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={17} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm phòng hoặc tên khách..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <X size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(
            [
              ['all', 'Tất cả'],
              ['occupied', 'Đang thuê'],
              ['vacant', 'Phòng trống'],
              ['expiring', 'Sắp hết HĐ'],
              ['expired', 'Hết HĐ'],
            ] as const
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setFilter(key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.primaryText : colors.textSecondary,
                    fontSize: 13,
                    fontWeight: '600',
                  }}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Empty state */}
        {activeTotalCount === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Chưa có phòng nào</Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Bấm nút + ở góc dưới bên phải để thêm phòng đầu tiên, hoặc nạp 20 phòng demo để trải nghiệm ngay.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <TouchableOpacity
                onPress={() => router.push('/room/new')}
                style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
              >
                <Plus size={16} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Thêm phòng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={seedDemoRooms}
                style={[styles.emptyBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Sparkles size={16} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>
                  20 phòng demo
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : visibleRooms.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Không tìm thấy phòng</Text>
            <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
              Thử đổi bộ lọc hoặc từ khoá tìm kiếm.
            </Text>
          </View>
        ) : (
          groupedByFloor.map(([floor, list]) => (
            <View key={floor} style={{ gap: 10 }}>
              <Text style={[styles.floorHeader, { color: colors.textSecondary }]}>
                TẦNG {floor} ({list.length} phòng)
              </Text>
              {list.map((room) => {
                const cycle = openCycleMap.get(room.id);
                const contract = getContractStatus(room.contractUntil);
                const meterDone = cycle ? isCycleMeterComplete(cycle, room, state.account) : false;
                const remaining = cycle ? Math.max(0, cycle.totalAmount - cycle.paidAmount) : 0;

                let cycleBadgeLabel = 'Trống';
                let cycleBadgeBg = colors.surfaceSecondary;
                let cycleBadgeColor = colors.textMuted;

                if (room.status === 'occupied' && cycle) {
                  if (!meterDone) {
                    cycleBadgeLabel = 'Chờ chốt số';
                    cycleBadgeBg = colors.warningSoft;
                    cycleBadgeColor = colors.warning;
                  } else if (remaining === 0 && cycle.totalAmount > 0) {
                    cycleBadgeLabel = 'Đã thu đủ';
                    cycleBadgeBg = colors.successSoft;
                    cycleBadgeColor = colors.success;
                  } else if (cycle.paidAmount > 0) {
                    cycleBadgeLabel = `Còn thiếu ${formatVnd(remaining)}`;
                    cycleBadgeBg = colors.infoSoft;
                    cycleBadgeColor = colors.info;
                  } else {
                    cycleBadgeLabel = `Phải thu ${formatVnd(cycle.totalAmount)}`;
                    cycleBadgeBg = colors.dangerSoft;
                    cycleBadgeColor = colors.danger;
                  }
                }

                return (
                  <TouchableOpacity
                    key={room.id}
                    onPress={() => router.push(`/room/${room.id}`)}
                    style={[
                      styles.roomCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.roomTopRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <Text style={[styles.roomCode, { color: colors.text }]}>{room.roomCode}</Text>
                        {selectedHouseId === 'all' && room.houseId && (
                          <Text style={[styles.houseTag, { color: colors.textMuted }]} numberOfLines={1}>
                            · {houseMap.get(room.houseId)}
                          </Text>
                        )}
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: cycleBadgeBg }]}>
                        <Text style={[styles.statusBadgeText, { color: cycleBadgeColor }]}>
                          {cycleBadgeLabel}
                        </Text>
                      </View>
                    </View>

                    {room.status === 'occupied' ? (
                      <View style={styles.roomMidRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Users size={14} color={colors.textSecondary} />
                          <Text style={[styles.tenantText, { color: colors.text }]}>
                            {room.tenantName} ({room.residentsCount} người)
                          </Text>
                        </View>
                        <Text style={[styles.rentText, { color: colors.textSecondary }]}>
                          {formatVnd(room.rent)}/tháng
                        </Text>
                      </View>
                    ) : (
                      <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                        Phòng đang trống · Giá niêm yết {formatVnd(room.rent)}/tháng
                      </Text>
                    )}

                    {room.status === 'occupied' && contract.status !== 'none' && (
                      <View style={styles.roomBottomRow}>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color:
                              contract.status === 'expired'
                                ? colors.danger
                                : contract.status === 'expiring_soon'
                                ? colors.warning
                                : colors.textMuted,
                          }}
                        >
                          {contract.label}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {/* Floating Add Room Button */}
      <TouchableOpacity
        onPress={() =>
          router.push({
            pathname: '/room/new',
            params:
              selectedHouseId !== 'all' && selectedHouseId !== 'unassigned'
                ? { houseId: selectedHouseId }
                : {},
          })
        }
        style={[styles.fab, { backgroundColor: colors.primary }]}
      >
        <Plus size={26} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, gap: 14, paddingBottom: 96 },
  summaryStrip: { flexDirection: 'row', gap: 10 },
  statPill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  statNum: { fontSize: 18, fontWeight: '800' },
  statLbl: { fontSize: 11.5, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  floorHeader: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  roomCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  roomTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  roomCode: { fontSize: 17, fontWeight: '800' },
  houseTag: { fontSize: 13, flexShrink: 1 },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  roomMidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tenantText: { fontSize: 14, fontWeight: '600' },
  rentText: { fontSize: 13, fontWeight: '600' },
  roomBottomRow: { flexDirection: 'row', alignItems: 'center' },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptyDesc: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
