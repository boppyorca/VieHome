import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Building2, Plus } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';

export function HouseFilterBar() {
  const { state, colors, selectedHouseId, setSelectedHouseId } = useApp();
  const router = useRouter();

  const activeHouses = state.houses.filter((h) => !h.archived);
  const unassignedCount = state.rooms.filter(
    (r) => r.status !== 'archived' && !r.houseId
  ).length;

  return (
    <View style={[styles.wrapper, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <TouchableOpacity
          onPress={() => setSelectedHouseId('all')}
          style={[
            styles.chip,
            {
              backgroundColor: selectedHouseId === 'all' ? colors.primary : colors.surfaceSecondary,
              borderColor: selectedHouseId === 'all' ? colors.primary : colors.border,
            },
          ]}
        >
          <Building2
            size={14}
            color={selectedHouseId === 'all' ? colors.primaryText : colors.textSecondary}
          />
          <Text
            style={[
              styles.chipText,
              { color: selectedHouseId === 'all' ? colors.primaryText : colors.text },
            ]}
          >
            Tất cả nhà
          </Text>
        </TouchableOpacity>

        {activeHouses.map((h) => {
          const active = selectedHouseId === h.id;
          return (
            <TouchableOpacity
              key={h.id}
              onPress={() => setSelectedHouseId(h.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.primaryText : colors.text },
                ]}
                numberOfLines={1}
              >
                {h.name}
              </Text>
            </TouchableOpacity>
          );
        })}

        {unassignedCount > 0 && (
          <TouchableOpacity
            onPress={() => setSelectedHouseId('unassigned')}
            style={[
              styles.chip,
              {
                backgroundColor:
                  selectedHouseId === 'unassigned' ? colors.warning : colors.warningSoft,
                borderColor: colors.warning,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: selectedHouseId === 'unassigned' ? '#FFFFFF' : colors.warning,
                },
              ]}
            >
              Chưa gán nhà ({unassignedCount})
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => router.push('/houses/new')}
          style={[
            styles.chip,
            {
              backgroundColor: 'transparent',
              borderColor: colors.border,
              borderStyle: 'dashed',
            },
          ]}
        >
          <Plus size={14} color={colors.primary} />
          <Text style={[styles.chipText, { color: colors.primary }]}>Thêm nhà</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
