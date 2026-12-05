import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AccountSettings,
  AppDatabaseState,
  ExtraFeeItem,
  House,
  OutboxMutation,
  OutboxOpType,
  Room,
  RoomCycle,
} from '@/types/models';
import {
  buildDemoSeedData,
  createDefaultAccountSettings,
  createInitialDatabaseState,
} from '@/utils/demoSeed';
import { buildCycleDatesForMonth, generateId, getNextYearMonth } from '@/utils/format';
import { generatePaymentCode } from '@/utils/paymentCode';
import { recalculateCycle } from '@/utils/pricing';
import { AppPalette, resolvePalette, useResolvedSystemScheme } from '@/constants/colors';
import { syncScheduledNotifications } from '@/utils/notifications';
import { useAuth } from '@/context/AuthContext';
import { getSupabaseClient } from '@/services/supabase';
import { fetchCloudSnapshot, pushLocalStateToCloud } from '@/services/cloudSync';
import {
  buildBatchRolloverPreview,
  buildNextCycleFromPrevious,
} from '@/utils/batchRollover';
import {
  enqueueOutboxMutation,
  getNextPendingMutation,
  markMutationPending,
  markMutationRejected,
  markMutationSyncing,
  removeMutation,
  retryAllRejectedMutations,
  retryMutation,
} from '@/utils/outboxQueue';
import { executeOutboxMutation } from '@/services/outboxExecutor';

const STORAGE_KEY = '@phongtro:db_v1';
const OUTBOX_STORAGE_KEY = '@phongtro:outbox_v1';

export interface AddOrUpdateRoomInput {
  houseId: string | null;
  roomCode: string;
  floor: number;
  photoUri: string | null;
  notes: string;
  isVacant?: boolean;
  tenantName: string;
  tenantPhone: string;
  residentsCount: number;
  contractUntil: string | null;
  deposit: number;
  rent: number;
  extraFees: ExtraFeeItem[];
  discount: number;
  meterDay: number;
  collectDay: number;
  prevElectric: number;
  prevWater: number;
  trackWaterMeter: boolean;
  useCustomElectricPricing: boolean;
  electricPricingOverride: Room['electricPricingOverride'];
  electricRateOverride: number;
  useCustomWaterPricing: boolean;
  waterPricingOverride: Room['waterPricingOverride'];
  waterRateOverride: number;
  flatWaterFeeOverride: number;
}

export interface VacateOptions {
  returnDeposit: boolean;
  deductDebtFromDeposit: boolean;
}

export interface AppContextValue {
  isReady: boolean;
  cloudSyncing: boolean;
  cloudSyncError: string | null;
  resyncFromCloud: () => Promise<void>;
  outbox: OutboxMutation[];
  flushOutbox: () => Promise<void>;
  retryOutboxMutation: (id: string) => Promise<void>;
  retryAllRejected: () => Promise<void>;
  discardOutboxMutation: (id: string) => Promise<void>;
  state: AppDatabaseState;
  colors: AppPalette;
  selectedHouseId: string | 'all' | 'unassigned';
  setSelectedHouseId: (id: string | 'all' | 'unassigned') => void;

  // Setup & Demo
  completeSetup: (opts: { useDemo: boolean; firstHouseName?: string }) => Promise<void>;
  seedDemoRooms: () => Promise<void>;
  clearAllRooms: () => Promise<void>;
  deleteAccountAndReset: () => Promise<void>;

  // Account & Settings
  updateAccount: (patch: Partial<AccountSettings>) => Promise<void>;
  refreshUnsentCycleUtilityRates: () => Promise<void>;

  // Houses
  addHouse: (input: {
    name: string;
    address: string;
    useCustomBank?: boolean;
    bankOverride?: House['bankOverride'];
  }) => Promise<{ ok: boolean; error?: string; house?: House }>;
  updateHouse: (
    houseId: string,
    patch: Partial<Omit<House, 'id' | 'createdAt'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  archiveHouse: (houseId: string) => Promise<{ ok: boolean; error?: string }>;
  restoreHouse: (houseId: string) => Promise<void>;
  transferRoomToHouse: (roomId: string, targetHouseId: string | null) => Promise<void>;

  // Rooms
  addRoom: (input: AddOrUpdateRoomInput) => Promise<{ ok: boolean; error?: string; room?: Room }>;
  updateRoom: (
    roomId: string,
    input: AddOrUpdateRoomInput
  ) => Promise<{ ok: boolean; error?: string }>;
  archiveRoom: (roomId: string) => Promise<void>;
  deleteRoomPermanently: (roomId: string) => Promise<void>;
  reletRoom: (
    roomId: string,
    input: {
      tenantName: string;
      tenantPhone: string;
      residentsCount: number;
      contractUntil: string | null;
      deposit: number;
      rent: number;
      prevElectric: number;
      prevWater: number;
      extraFees?: ExtraFeeItem[];
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  vacateRoom: (roomId: string, options: VacateOptions) => Promise<{ ok: boolean; error?: string }>;

  // Meter Readings & Billing Cycles
  getOpenCycleForRoom: (roomId: string) => RoomCycle | undefined;
  saveMeterReading: (params: {
    roomId: string;
    currElectric: number | null;
    currWater: number | null;
    electricPhotoUri?: string | null;
    waterPhotoUri?: string | null;
  }) => Promise<{ ok: boolean; error?: string; warningResend?: boolean }>;
  removeMeterPhoto: (roomId: string, meter: 'electric' | 'water') => Promise<void>;
  markInvoiceSent: (cycleId: string, sent?: boolean) => Promise<void>;
  recordFullPayment: (cycleId: string) => Promise<void>;
  recordPartialPayment: (
    cycleId: string,
    addedAmount: number
  ) => Promise<{ ok: boolean; error?: string }>;
  openNextRoomCycle: (
    roomId: string,
    customDates?: { startDate?: string; endDate?: string; dueDate?: string }
  ) => Promise<{ ok: boolean; error?: string; carriedDebt?: number }>;
  batchOpenNextCycles: (
    houseFilter: string | 'all' | 'unassigned'
  ) => Promise<{ openedCount: number; skippedCount: number }>;
  batchMarkInvoicesSent: (cycleIds: string[]) => Promise<number>;
  assignUnmatchedTransfer: (transferId: string, cycleId: string) => Promise<void>;
  dismissUnmatchedTransfer: (transferId: string) => Promise<void>;

  // Feedback & Backup
  submitFeedback: (topic: 'bug' | 'feature' | 'other', content: string) => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => Promise<{ ok: boolean; error?: string }>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isReady, setIsReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [outbox, setOutbox] = useState<OutboxMutation[]>([]);
  const outboxRef = useRef<OutboxMutation[]>([]);
  useEffect(() => {
    outboxRef.current = outbox;
  }, [outbox]);
  const isFlushingRef = useRef(false);
  const [state, setState] = useState<AppDatabaseState>(() => createInitialDatabaseState());
  const stateRef = useRef<AppDatabaseState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const hydratedUserIdRef = useRef<string | null>(null);
  const [selectedHouseId, setSelectedHouseId] = useState<string | 'all' | 'unassigned'>('all');
  const systemScheme = useResolvedSystemScheme();

  const colors = useMemo(
    () => resolvePalette(state.account.theme, systemScheme),
    [state.account.theme, systemScheme]
  );

  // Load persisted state on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const rawOutbox = await AsyncStorage.getItem(OUTBOX_STORAGE_KEY);
        if (rawOutbox && mounted) {
          const parsedOutbox = JSON.parse(rawOutbox) as OutboxMutation[];
          if (Array.isArray(parsedOutbox)) {
            setOutbox(parsedOutbox);
            outboxRef.current = parsedOutbox;
          }
        }
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as Partial<AppDatabaseState>;
          const defaults = createInitialDatabaseState();
          setState({
            ...defaults,
            ...parsed,
            account: {
              ...defaults.account,
              ...(parsed.account ?? {}),
              bank: { ...defaults.account.bank, ...(parsed.account?.bank ?? {}) },
              notifications: {
                ...defaults.account.notifications,
                ...(parsed.account?.notifications ?? {}),
              },
            },
            houses: parsed.houses ?? [],
            rooms: parsed.rooms ?? [],
            cycles: parsed.cycles ?? [],
            feedbacks: parsed.feedbacks ?? [],
          });
        }
      } catch (e) {
        console.warn('Failed to load state from AsyncStorage:', e);
      } finally {
        if (mounted) setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback(async (updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    let nextSnap!: AppDatabaseState;
    setState((prev) => {
      nextSnap = {
        ...updater(prev),
        lastSyncedAt: new Date().toISOString(),
      };
      return nextSnap;
    });
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextSnap));
    } catch (e) {
      console.warn('Failed to persist state:', e);
    }
    return nextSnap;
  }, []);

  const hydrateForUser = useCallback(
    async (uid: string, email: string) => {
      const client = getSupabaseClient();
      if (!client) return;
      setCloudSyncing(true);
      setCloudSyncError(null);
      try {
        const snapshot = await fetchCloudSnapshot(client, uid);
        if (snapshot.hasCloudData) {
          await persist((prev) => ({
            ...prev,
            account: snapshot.account ?? {
              ...prev.account,
              email: email || prev.account.email,
              hasCompletedSetup: true,
              skipDemoSeed: true,
            },
            houses: snapshot.houses,
            rooms: snapshot.rooms,
            cycles: snapshot.cycles,
            paymentEntries: snapshot.paymentEntries,
            unmatchedTransfers: snapshot.unmatchedTransfers,
            pendingSyncCount: 0,
          }));
        } else {
          const current = stateRef.current;
          if (!current.account.skipDemoSeed) {
            const cleanedAccount: AccountSettings = {
              ...createDefaultAccountSettings(),
              email: email || current.account.email,
              hasCompletedSetup: true,
              skipDemoSeed: true,
            };
            const wiped = await persist((prev) => ({
              ...prev,
              account: cleanedAccount,
              houses: [],
              rooms: [],
              cycles: [],
              paymentEntries: [],
              unmatchedTransfers: [],
              pendingSyncCount: 0,
            }));
            await pushLocalStateToCloud(client, uid, wiped);
          } else {
            const withEmail = await persist((prev) => ({
              ...prev,
              account: {
                ...prev.account,
                email: email || prev.account.email,
                hasCompletedSetup: true,
                skipDemoSeed: true,
              },
            }));
            await pushLocalStateToCloud(client, uid, withEmail);
          }
        }
        hydratedUserIdRef.current = uid;
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Lỗi đồng bộ dữ liệu Cloud';
        setCloudSyncError(message);
      } finally {
        setCloudSyncing(false);
      }
    },
    [persist]
  );

  useEffect(() => {
    if (!isReady) return;
    if (!user) {
      hydratedUserIdRef.current = null;
      return;
    }
    if (hydratedUserIdRef.current === user.id) return;
    void hydrateForUser(user.id, user.email ?? '');
  }, [isReady, user, hydrateForUser]);

  const resyncFromCloud = useCallback(async () => {
    if (!user) return;
    await hydrateForUser(user.id, user.email ?? '');
  }, [user, hydrateForUser]);

  const persistOutbox = useCallback(async (updater: (prev: OutboxMutation[]) => OutboxMutation[]) => {
    const next = updater(outboxRef.current);
    outboxRef.current = next;
    setOutbox(next);
    try {
      await AsyncStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn('Failed to persist outbox:', e);
    }
    return next;
  }, []);

  const flushOutbox = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !user || isFlushingRef.current) return;
    isFlushingRef.current = true;
    try {
      while (true) {
        const next = getNextPendingMutation(outboxRef.current);
        if (!next) break;
        await persistOutbox((prev) => markMutationSyncing(prev, next.id));
        const res = await executeOutboxMutation(client, user.id, next);
        if (res.ok) {
          await persistOutbox((prev) => removeMutation(prev, next.id));
        } else if (res.retryable) {
          await persistOutbox((prev) => markMutationPending(prev, next.id, res.errorMessage));
          break;
        } else {
          await persistOutbox((prev) =>
            markMutationRejected(prev, next.id, res.errorMessage ?? 'Máy chủ từ chối thay đổi')
          );
        }
      }
    } finally {
      isFlushingRef.current = false;
    }
  }, [user, persistOutbox]);

  const enqueueMutation = useCallback(
    async (opType: OutboxOpType, payload: Record<string, unknown>) => {
      if (!user) return;
      const id = generateId('mut');
      await persistOutbox((prev) => enqueueOutboxMutation(prev, opType, payload, id));
      void flushOutbox();
    },
    [user, persistOutbox, flushOutbox]
  );

  const retryOutboxMutation = useCallback(
    async (id: string) => {
      await persistOutbox((prev) => retryMutation(prev, id));
      await flushOutbox();
    },
    [persistOutbox, flushOutbox]
  );

  const retryAllRejected = useCallback(async () => {
    await persistOutbox((prev) => retryAllRejectedMutations(prev));
    await flushOutbox();
  }, [persistOutbox, flushOutbox]);

  const discardOutboxMutation = useCallback(
    async (id: string) => {
      await persistOutbox((prev) => removeMutation(prev, id));
    },
    [persistOutbox]
  );

  useEffect(() => {
    if (isReady && user && outboxRef.current.some((m) => m.status === 'pending')) {
      void flushOutbox();
    }
  }, [isReady, user, flushOutbox]);

  const completeSetup = useCallback(
    async (opts: { useDemo: boolean; firstHouseName?: string }) => {
      if (opts.useDemo) {
        await persist((prev) => {
          const demo = buildDemoSeedData(prev.account);
          return {
            ...prev,
            account: { ...demo.account, hasCompletedSetup: true },
            houses: demo.houses,
            rooms: demo.rooms,
            cycles: demo.cycles,
          };
        });
      } else {
        await persist((prev) => {
          const houses = [...prev.houses];
          if (opts.firstHouseName?.trim() && houses.length === 0) {
            houses.push({
              id: generateId('house'),
              name: opts.firstHouseName.trim(),
              address: '',
              archived: false,
              useCustomBank: false,
              bankOverride: { bankBin: '970436', bankAccountNumber: '', bankAccountName: '' },
              createdAt: new Date().toISOString(),
            });
          }
          return {
            ...prev,
            account: {
              ...prev.account,
              hasCompletedSetup: true,
              skipDemoSeed: true,
            },
            houses,
          };
        });
      }
    },
    [persist]
  );

  const seedDemoRooms = useCallback(async () => {
    const snap = await persist((prev) => {
      const demo = buildDemoSeedData(prev.account);
      return {
        ...prev,
        account: { ...demo.account, hasCompletedSetup: true },
        houses: demo.houses,
        rooms: demo.rooms,
        cycles: demo.cycles,
      };
    });
    setSelectedHouseId('all');
    await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
  }, [persist]);

  const clearAllRooms = useCallback(async () => {
    const snap = await persist((prev) => ({
      ...prev,
      account: { ...prev.account, skipDemoSeed: true },
      rooms: [],
      cycles: [],
    }));
    await syncScheduledNotifications(snap.account, [], []);
  }, [persist]);

  const deleteAccountAndReset = useCallback(async () => {
    const fresh = createInitialDatabaseState();
    setState(fresh);
    setSelectedHouseId('all');
    await AsyncStorage.removeItem(STORAGE_KEY);
    await syncScheduledNotifications(fresh.account, [], []);
  }, []);

  const updateAccount = useCallback(
    async (patch: Partial<AccountSettings>) => {
      const snap = await persist((prev) => {
        const nextAcc: AccountSettings = {
          ...prev.account,
          ...patch,
          bank: patch.bank ? { ...prev.account.bank, ...patch.bank } : prev.account.bank,
          notifications: patch.notifications
            ? { ...prev.account.notifications, ...patch.notifications }
            : prev.account.notifications,
        };
        // Recalculate unsent open cycles so default utility pricing updates take effect immediately
        const roomMap = new Map(prev.rooms.map((r) => [r.id, r]));
        const nextCycles = prev.cycles.map((c) => {
          if (c.status === 'open' && !c.invoiceSent) {
            const room = roomMap.get(c.roomId);
            if (room) return recalculateCycle(c, room, nextAcc);
          }
          return c;
        });
        return {
          ...prev,
          account: nextAcc,
          cycles: nextCycles,
        };
      });
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      await enqueueMutation('upsert_profile', { account: snap.account });
    },
    [persist, enqueueMutation]
  );

  const refreshUnsentCycleUtilityRates = useCallback(async () => {
    await persist((prev) => {
      const roomMap = new Map(prev.rooms.map((r) => [r.id, r]));
      const nextCycles = prev.cycles.map((c) => {
        if (c.status === 'open' && !c.invoiceSent) {
          const room = roomMap.get(c.roomId);
          if (room) return recalculateCycle(c, room, prev.account);
        }
        return c;
      });
      return { ...prev, cycles: nextCycles };
    });
  }, [persist]);

  const addHouse = useCallback(
    async (input: {
      name: string;
      address: string;
      useCustomBank?: boolean;
      bankOverride?: House['bankOverride'];
    }) => {
      const trimmed = input.name.trim();
      if (!trimmed) {
        return { ok: false, error: 'Nhập tên nhà trọ.' };
      }
      const newHouse: House = {
        id: generateId('house'),
        name: trimmed,
        address: input.address.trim(),
        archived: false,
        useCustomBank: Boolean(input.useCustomBank),
        bankOverride: input.bankOverride ?? {
          bankBin: '970436',
          bankAccountNumber: '',
          bankAccountName: '',
        },
        createdAt: new Date().toISOString(),
      };
      await persist((prev) => ({
        ...prev,
        houses: [...prev.houses, newHouse],
      }));
      await enqueueMutation('upsert_house', { house: newHouse });
      return { ok: true, house: newHouse };
    },
    [persist, enqueueMutation]
  );

  const updateHouse = useCallback(
    async (houseId: string, patch: Partial<Omit<House, 'id' | 'createdAt'>>) => {
      if (patch.name !== undefined && !patch.name.trim()) {
        return { ok: false, error: 'Nhập tên nhà trọ.' };
      }
      const snap = await persist((prev) => ({
        ...prev,
        houses: prev.houses.map((h) => (h.id === houseId ? { ...h, ...patch } : h)),
      }));
      const updated = snap.houses.find((h) => h.id === houseId);
      if (updated) await enqueueMutation('upsert_house', { house: updated });
      return { ok: true };
    },
    [persist, enqueueMutation]
  );

  const archiveHouse = useCallback(
    async (houseId: string) => {
      const activeRoomsInHouse = state.rooms.filter(
        (r) => r.houseId === houseId && r.status !== 'archived'
      );
      if (activeRoomsInHouse.length > 0) {
        return {
          ok: false,
          error: `Còn ${activeRoomsInHouse.length} phòng trong nhà này, hãy chuyển hoặc lưu trữ phòng trước.`,
        };
      }
      await persist((prev) => ({
        ...prev,
        houses: prev.houses.map((h) => (h.id === houseId ? { ...h, archived: true } : h)),
      }));
      if (selectedHouseId === houseId) setSelectedHouseId('all');
      return { ok: true };
    },
    [persist, selectedHouseId, state.rooms]
  );

  const restoreHouse = useCallback(
    async (houseId: string) => {
      await persist((prev) => ({
        ...prev,
        houses: prev.houses.map((h) => (h.id === houseId ? { ...h, archived: false } : h)),
      }));
    },
    [persist]
  );

  const transferRoomToHouse = useCallback(
    async (roomId: string, targetHouseId: string | null) => {
      await persist((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId ? { ...r, houseId: targetHouseId, updatedAt: new Date().toISOString() } : r
        ),
      }));
    },
    [persist]
  );

  const addRoom = useCallback(
    async (input: AddOrUpdateRoomInput) => {
      const code = input.roomCode.trim();
      if (!code) return { ok: false, error: 'Nhập tên phòng (ví dụ P301).' };
      if (input.floor <= 0 || !Number.isInteger(input.floor)) {
        return { ok: false, error: 'Tầng phải là số nguyên lớn hơn 0.' };
      }
      if (input.meterDay < 1 || input.meterDay > 31) {
        return { ok: false, error: 'Ngày ghi điện/nước phải từ 1 đến 31.' };
      }
      if (input.collectDay < 1 || input.collectDay > 31) {
        return { ok: false, error: 'Ngày thu tiền phải từ 1 đến 31.' };
      }

      const duplicate = state.rooms.find(
        (r) =>
          r.status !== 'archived' &&
          r.houseId === input.houseId &&
          r.roomCode.toLowerCase() === code.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Mã ${code} đã có trong nhà này.` };
      }

      const isVacant = Boolean(input.isVacant) || !input.tenantName.trim();
      if (!isVacant && input.rent <= 0) {
        return { ok: false, error: 'Tiền phòng không hợp lệ.' };
      }

      const now = new Date();
      const newRoom: Room = {
        id: generateId('room'),
        houseId: input.houseId,
        roomCode: code,
        floor: input.floor,
        photoUri: input.photoUri,
        notes: input.notes.trim(),
        status: isVacant ? 'vacant' : 'occupied',
        tenantName: isVacant ? '' : input.tenantName.trim(),
        tenantPhone: isVacant ? '' : input.tenantPhone.trim(),
        residentsCount: Math.max(1, input.residentsCount || 1),
        contractUntil: isVacant ? null : input.contractUntil,
        deposit: Math.max(0, input.deposit || 0),
        depositReturnedAt: null,
        rent: Math.max(0, input.rent || 0),
        extraFees: input.extraFees,
        discount: Math.max(0, input.discount || 0),
        meterDay: input.meterDay,
        collectDay: input.collectDay,
        prevElectric: Math.max(0, input.prevElectric || 0),
        prevWater: Math.max(0, input.prevWater || 0),
        trackWaterMeter: input.trackWaterMeter,
        useCustomElectricPricing: input.useCustomElectricPricing,
        electricPricingOverride: input.electricPricingOverride,
        electricRateOverride: input.electricRateOverride,
        useCustomWaterPricing: input.useCustomWaterPricing,
        waterPricingOverride: input.waterPricingOverride,
        waterRateOverride: input.waterRateOverride,
        flatWaterFeeOverride: input.flatWaterFeeOverride,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };

      let newCycle: RoomCycle | null = null;
      if (!isVacant) {
        const dates = buildCycleDatesForMonth(
          now.getFullYear(),
          now.getMonth() + 1,
          newRoom.collectDay
        );
        const firstCycleId = generateId('cycle');
        const rawCyc: RoomCycle = {
          id: firstCycleId,
          roomId: newRoom.id,
          ...dates,
          tenantName: newRoom.tenantName,
          tenantPhone: newRoom.tenantPhone,
          residentsCount: newRoom.residentsCount,
          rent: newRoom.rent,
          extraFees: newRoom.extraFees,
          extraFeesTotal: 0,
          discount: newRoom.discount,
          priorDebt: 0,
          prevElectric: newRoom.prevElectric,
          currElectric: null,
          electricPhotoUri: null,
          electricReadAt: null,
          electricCost: 0,
          electricSummary: '',
          electricBreakdown: [],
          trackWaterMeter: newRoom.trackWaterMeter,
          prevWater: newRoom.prevWater,
          currWater: null,
          waterPhotoUri: null,
          waterReadAt: null,
          waterCost: 0,
          waterDrainageCost: 0,
          waterVatCost: 0,
          waterSummary: '',
          waterBreakdown: [],
          totalAmount: 0,
          paidAmount: 0,
          paidAt: null,
          invoiceSent: false,
          invoiceSentAt: null,
          status: 'open',
          vacatedAt: null,
          notes: '',
          paymentCode: generatePaymentCode(firstCycleId),
        };
        newCycle = recalculateCycle(rawCyc, newRoom, state.account);
      }

      const snap = await persist((prev) => ({
        ...prev,
        rooms: [...prev.rooms, newRoom],
        cycles: newCycle ? [...prev.cycles, newCycle] : prev.cycles,
      }));
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      return { ok: true, room: newRoom };
    },
    [persist, state.account, state.rooms]
  );

  const updateRoom = useCallback(
    async (roomId: string, input: AddOrUpdateRoomInput) => {
      const code = input.roomCode.trim();
      if (!code) return { ok: false, error: 'Nhập tên phòng (ví dụ P301).' };
      if (input.floor <= 0 || !Number.isInteger(input.floor)) {
        return { ok: false, error: 'Tầng phải là số nguyên lớn hơn 0.' };
      }
      const duplicate = state.rooms.find(
        (r) =>
          r.id !== roomId &&
          r.status !== 'archived' &&
          r.houseId === input.houseId &&
          r.roomCode.toLowerCase() === code.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Mã ${code} đã có trong nhà này.` };
      }

      const snap = await persist((prev) => {
        let updatedRoomObj: Room | null = null;
        const nextRooms = prev.rooms.map((r) => {
          if (r.id !== roomId) return r;
          const isOccupied = Boolean(input.tenantName.trim()) && !input.isVacant;
          updatedRoomObj = {
            ...r,
            houseId: input.houseId,
            roomCode: code,
            floor: input.floor,
            photoUri: input.photoUri,
            notes: input.notes.trim(),
            status: isOccupied ? 'occupied' : 'vacant',
            tenantName: isOccupied ? input.tenantName.trim() : '',
            tenantPhone: isOccupied ? input.tenantPhone.trim() : '',
            residentsCount: Math.max(1, input.residentsCount || 1),
            contractUntil: isOccupied ? input.contractUntil : null,
            deposit: Math.max(0, input.deposit || 0),
            rent: Math.max(0, input.rent || 0),
            extraFees: input.extraFees,
            discount: Math.max(0, input.discount || 0),
            meterDay: input.meterDay,
            collectDay: input.collectDay,
            prevElectric: Math.max(0, input.prevElectric || 0),
            prevWater: Math.max(0, input.prevWater || 0),
            trackWaterMeter: input.trackWaterMeter,
            useCustomElectricPricing: input.useCustomElectricPricing,
            electricPricingOverride: input.electricPricingOverride,
            electricRateOverride: input.electricRateOverride,
            useCustomWaterPricing: input.useCustomWaterPricing,
            waterPricingOverride: input.waterPricingOverride,
            waterRateOverride: input.waterRateOverride,
            flatWaterFeeOverride: input.flatWaterFeeOverride,
            updatedAt: new Date().toISOString(),
          };
          return updatedRoomObj;
        });

        let nextCycles = [...prev.cycles];
        if (updatedRoomObj) {
          const roomRef: Room = updatedRoomObj;
          const existingOpen = nextCycles.find(
            (c) => c.roomId === roomId && c.status === 'open'
          );
          if (roomRef.status === 'occupied') {
            if (existingOpen) {
              nextCycles = nextCycles.map((c) => {
                if (c.id !== existingOpen.id) return c;
                const prevTotal = c.totalAmount;
                const patched: RoomCycle = {
                  ...c,
                  tenantName: roomRef.tenantName,
                  tenantPhone: roomRef.tenantPhone,
                  residentsCount: roomRef.residentsCount,
                  rent: roomRef.rent,
                  extraFees: roomRef.extraFees,
                  discount: roomRef.discount,
                  prevElectric: roomRef.prevElectric,
                  prevWater: roomRef.prevWater,
                  trackWaterMeter: roomRef.trackWaterMeter,
                };
                const recalc = recalculateCycle(patched, roomRef, prev.account);
                if (c.invoiceSent && recalc.totalAmount !== prevTotal) {
                  recalc.invoiceSent = false;
                }
                return recalc;
              });
            } else {
              const now = new Date();
              const dates = buildCycleDatesForMonth(
                now.getFullYear(),
                now.getMonth() + 1,
                roomRef.collectDay
              );
              const rawCyc: RoomCycle = {
                id: generateId('cycle'),
                roomId: roomRef.id,
                ...dates,
                tenantName: roomRef.tenantName,
                tenantPhone: roomRef.tenantPhone,
                residentsCount: roomRef.residentsCount,
                rent: roomRef.rent,
                extraFees: roomRef.extraFees,
                extraFeesTotal: 0,
                discount: roomRef.discount,
                priorDebt: 0,
                prevElectric: roomRef.prevElectric,
                currElectric: null,
                electricPhotoUri: null,
                electricReadAt: null,
                electricCost: 0,
                electricSummary: '',
                electricBreakdown: [],
                trackWaterMeter: roomRef.trackWaterMeter,
                prevWater: roomRef.prevWater,
                currWater: null,
                waterPhotoUri: null,
                waterReadAt: null,
                waterCost: 0,
                waterDrainageCost: 0,
                waterVatCost: 0,
                waterSummary: '',
                waterBreakdown: [],
                totalAmount: 0,
                paidAmount: 0,
                paidAt: null,
                invoiceSent: false,
                invoiceSentAt: null,
                status: 'open',
                vacatedAt: null,
                notes: '',
              };
              nextCycles.push(recalculateCycle(rawCyc, roomRef, prev.account));
            }
          }
        }

        return { ...prev, rooms: nextRooms, cycles: nextCycles };
      });

      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      return { ok: true };
    },
    [persist, state.rooms]
  );

  const archiveRoom = useCallback(
    async (roomId: string) => {
      const snap = await persist((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId ? { ...r, status: 'archived', updatedAt: new Date().toISOString() } : r
        ),
        cycles: prev.cycles.map((c) =>
          c.roomId === roomId && c.status === 'open' ? { ...c, status: 'closed' } : c
        ),
      }));
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
    },
    [persist]
  );

  const deleteRoomPermanently = useCallback(
    async (roomId: string) => {
      const snap = await persist((prev) => ({
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== roomId),
        cycles: prev.cycles.filter((c) => c.roomId !== roomId),
      }));
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
    },
    [persist]
  );

  const reletRoom = useCallback(
    async (
      roomId: string,
      input: {
        tenantName: string;
        tenantPhone: string;
        residentsCount: number;
        contractUntil: string | null;
        deposit: number;
        rent: number;
        prevElectric: number;
        prevWater: number;
        extraFees?: ExtraFeeItem[];
      }
    ) => {
      if (!input.tenantName.trim()) {
        return { ok: false, error: 'Nhập tên người thuê.' };
      }
      if (input.rent <= 0) {
        return { ok: false, error: 'Tiền phòng không hợp lệ.' };
      }

      const snap = await persist((prev) => {
        let updatedRoom: Room | null = null;
        const nextRooms = prev.rooms.map((r) => {
          if (r.id !== roomId) return r;
          updatedRoom = {
            ...r,
            status: 'occupied',
            tenantName: input.tenantName.trim(),
            tenantPhone: input.tenantPhone.trim(),
            residentsCount: Math.max(1, input.residentsCount || 1),
            contractUntil: input.contractUntil,
            deposit: Math.max(0, input.deposit || 0),
            depositReturnedAt: null,
            rent: input.rent,
            prevElectric: Math.max(0, input.prevElectric || 0),
            prevWater: Math.max(0, input.prevWater || 0),
            extraFees: input.extraFees ?? r.extraFees,
            updatedAt: new Date().toISOString(),
          };
          return updatedRoom;
        });

        const nextCycles = prev.cycles.map((c) =>
          c.roomId === roomId && c.status === 'open' ? { ...c, status: 'closed' as const } : c
        );

        if (updatedRoom) {
          const rRef: Room = updatedRoom;
          const now = new Date();
          const dates = buildCycleDatesForMonth(
            now.getFullYear(),
            now.getMonth() + 1,
            rRef.collectDay
          );
          const rawCyc: RoomCycle = {
            id: generateId('cycle'),
            roomId: rRef.id,
            ...dates,
            tenantName: rRef.tenantName,
            tenantPhone: rRef.tenantPhone,
            residentsCount: rRef.residentsCount,
            rent: rRef.rent,
            extraFees: rRef.extraFees,
            extraFeesTotal: 0,
            discount: rRef.discount,
            priorDebt: 0,
            prevElectric: rRef.prevElectric,
            currElectric: null,
            electricPhotoUri: null,
            electricReadAt: null,
            electricCost: 0,
            electricSummary: '',
            electricBreakdown: [],
            trackWaterMeter: rRef.trackWaterMeter,
            prevWater: rRef.prevWater,
            currWater: null,
            waterPhotoUri: null,
            waterReadAt: null,
            waterCost: 0,
            waterDrainageCost: 0,
            waterVatCost: 0,
            waterSummary: '',
            waterBreakdown: [],
            totalAmount: 0,
            paidAmount: 0,
            paidAt: null,
            invoiceSent: false,
            invoiceSentAt: null,
            status: 'open',
            vacatedAt: null,
            notes: '',
          };
          nextCycles.push(recalculateCycle(rawCyc, rRef, prev.account));
        }

        return { ...prev, rooms: nextRooms, cycles: nextCycles };
      });
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      return { ok: true };
    },
    [persist]
  );

  const vacateRoom = useCallback(
    async (roomId: string, options: VacateOptions) => {
      const nowIso = new Date().toISOString();
      const snap = await persist((prev) => {
        const openCycle = prev.cycles.find((c) => c.roomId === roomId && c.status === 'open');
        const finalElectric =
          openCycle?.currElectric !== null && openCycle?.currElectric !== undefined
            ? openCycle.currElectric
            : undefined;
        const finalWater =
          openCycle?.currWater !== null && openCycle?.currWater !== undefined
            ? openCycle.currWater
            : undefined;

        const nextRooms = prev.rooms.map((r) => {
          if (r.id !== roomId) return r;
          return {
            ...r,
            status: 'vacant' as const,
            tenantName: '',
            tenantPhone: '',
            contractUntil: null,
            depositReturnedAt: options.returnDeposit ? nowIso : null,
            prevElectric: finalElectric !== undefined ? finalElectric : r.prevElectric,
            prevWater: finalWater !== undefined ? finalWater : r.prevWater,
            updatedAt: nowIso,
          };
        });

        const nextCycles = prev.cycles.map((c) => {
          if (c.roomId !== roomId || c.status !== 'open') return c;
          let paidAmount = c.paidAmount;
          if (options.deductDebtFromDeposit && c.totalAmount > c.paidAmount) {
            const room = prev.rooms.find((rm) => rm.id === roomId);
            const dep = room?.deposit ?? 0;
            paidAmount = Math.min(c.totalAmount, c.paidAmount + dep);
          }
          return {
            ...c,
            paidAmount,
            status: 'closed' as const,
            vacatedAt: nowIso,
          };
        });

        return { ...prev, rooms: nextRooms, cycles: nextCycles };
      });

      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      return { ok: true };
    },
    [persist]
  );

  const getOpenCycleForRoom = useCallback(
    (roomId: string) => state.cycles.find((c) => c.roomId === roomId && c.status === 'open'),
    [state.cycles]
  );

  const saveMeterReading = useCallback(
    async (params: {
      roomId: string;
      currElectric: number | null;
      currWater: number | null;
      electricPhotoUri?: string | null;
      waterPhotoUri?: string | null;
    }) => {
      const room = state.rooms.find((r) => r.id === params.roomId);
      if (!room) return { ok: false, error: 'Không tìm thấy phòng.' };
      const openCycle = state.cycles.find(
        (c) => c.roomId === params.roomId && c.status === 'open'
      );
      if (!openCycle) return { ok: false, error: 'Phòng chưa có kỳ thu đang mở.' };

      if (params.currElectric !== null && params.currElectric < openCycle.prevElectric) {
        return {
          ok: false,
          error: `Chỉ số điện phải là số nguyên từ ${openCycle.prevElectric} trở lên.`,
        };
      }
      if (
        room.trackWaterMeter &&
        params.currWater !== null &&
        params.currWater < openCycle.prevWater
      ) {
        return {
          ok: false,
          error: `Chỉ số nước phải là số nguyên từ ${openCycle.prevWater} trở lên.`,
        };
      }

      const nowIso = new Date().toISOString();
      let warningResend = false;

      const snap = await persist((prev) => {
        const nextCycles = prev.cycles.map((c) => {
          if (c.id !== openCycle.id) return c;
          const prevTotal = c.totalAmount;
          const updated: RoomCycle = {
            ...c,
            currElectric: params.currElectric,
            electricPhotoUri:
              params.electricPhotoUri !== undefined ? params.electricPhotoUri : c.electricPhotoUri,
            electricReadAt: params.currElectric !== null ? nowIso : null,
            currWater: room.trackWaterMeter ? params.currWater : null,
            waterPhotoUri:
              params.waterPhotoUri !== undefined ? params.waterPhotoUri : c.waterPhotoUri,
            waterReadAt: room.trackWaterMeter && params.currWater !== null ? nowIso : null,
          };
          const recalc = recalculateCycle(updated, room, prev.account);
          if (c.invoiceSent && recalc.totalAmount !== prevTotal) {
            warningResend = true;
            recalc.invoiceSent = false;
          }
          return recalc;
        });

        return { ...prev, cycles: nextCycles };
      });

      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      const updatedCycle = snap.cycles.find((c) => c.id === openCycle.id);
      if (updatedCycle) {
        await enqueueMutation('upsert_cycle', { cycle: updatedCycle });
      }
      return { ok: true, warningResend };
    },
    [persist, enqueueMutation, state.cycles, state.rooms]
  );

  const removeMeterPhoto = useCallback(
    async (roomId: string, meter: 'electric' | 'water') => {
      const snap = await persist((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) => {
          if (c.roomId !== roomId || c.status !== 'open') return c;
          return meter === 'electric'
            ? { ...c, electricPhotoUri: null }
            : { ...c, waterPhotoUri: null };
        }),
      }));
      const updatedCycle = snap.cycles.find((c) => c.roomId === roomId && c.status === 'open');
      if (updatedCycle) {
        await enqueueMutation('upsert_cycle', { cycle: updatedCycle });
      }
    },
    [persist, enqueueMutation]
  );

  const markInvoiceSent = useCallback(
    async (cycleId: string, sent = true) => {
      const snap = await persist((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) =>
          c.id === cycleId
            ? { ...c, invoiceSent: sent, invoiceSentAt: sent ? new Date().toISOString() : null }
            : c
        ),
      }));
      const updatedCycle = snap.cycles.find((c) => c.id === cycleId);
      if (updatedCycle) {
        await enqueueMutation('upsert_cycle', { cycle: updatedCycle });
      }
    },
    [persist, enqueueMutation]
  );

  const recordFullPayment = useCallback(
    async (cycleId: string) => {
      const cyc = state.cycles.find((c) => c.id === cycleId);
      const addedAmount = cyc ? Math.max(0, cyc.totalAmount - cyc.paidAmount) : 0;
      const nowIso = new Date().toISOString();
      const snap = await persist((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) =>
          c.id === cycleId
            ? {
                ...c,
                paidAmount: c.totalAmount,
                paidAt: nowIso,
                invoiceSent: true,
              }
            : c
        ),
      }));
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      if (addedAmount > 0) {
        await enqueueMutation('add_payment_entry', {
          entryId: generateId('pay'),
          cycleId,
          amount: addedAmount,
          source: 'manual',
          note: 'Đánh dấu thu đủ',
          paidAt: nowIso,
        });
      }
    },
    [persist, enqueueMutation, state.cycles]
  );

  const recordPartialPayment = useCallback(
    async (cycleId: string, addedAmount: number) => {
      if (addedAmount <= 0) {
        return { ok: false, error: 'Nhập số tiền CK lớn hơn 0.' };
      }
      const cyc = state.cycles.find((c) => c.id === cycleId);
      if (!cyc) return { ok: false, error: 'Không tìm thấy hoá đơn.' };
      const remaining = Math.max(0, cyc.totalAmount - cyc.paidAmount);
      if (addedAmount > remaining) {
        return { ok: false, error: `Không vượt quá ${remaining.toLocaleString('vi-VN')} đ còn lại.` };
      }

      const nowIso = new Date().toISOString();
      const snap = await persist((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) =>
          c.id === cycleId
            ? {
                ...c,
                paidAmount: c.paidAmount + addedAmount,
                paidAt: nowIso,
                invoiceSent: true,
              }
            : c
        ),
      }));
      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      await enqueueMutation('add_payment_entry', {
        entryId: generateId('pay'),
        cycleId,
        amount: addedAmount,
        source: 'manual',
        note: 'Thu một phần',
        paidAt: nowIso,
      });
      return { ok: true };
    },
    [persist, enqueueMutation, state.cycles]
  );

  const openNextRoomCycle = useCallback(
    async (
      roomId: string,
      customDates?: { startDate?: string; endDate?: string; dueDate?: string }
    ) => {
      const room = state.rooms.find((r) => r.id === roomId);
      if (!room) return { ok: false, error: 'Không tìm thấy phòng.' };
      const curCycle = state.cycles.find((c) => c.roomId === roomId && c.status === 'open');
      if (!curCycle) return { ok: false, error: 'Phòng không có kỳ hiện tại đang mở.' };

      const newBaselineElec =
        curCycle.currElectric !== null ? curCycle.currElectric : curCycle.prevElectric;
      const newBaselineWater =
        curCycle.currWater !== null ? curCycle.currWater : curCycle.prevWater;
      const carriedDebt = curCycle.totalAmount - curCycle.paidAmount;

      const nextYm = getNextYearMonth(curCycle.cycleMonth);
      const nextDates = buildCycleDatesForMonth(nextYm.year, nextYm.month, room.collectDay);

      const snap = await persist((prev) => {
        const updatedRoom: Room = {
          ...room,
          prevElectric: newBaselineElec,
          prevWater: newBaselineWater,
          updatedAt: new Date().toISOString(),
        };

        const closedOldCycles = prev.cycles.map((c) =>
          c.id === curCycle.id ? { ...c, status: 'closed' as const } : c
        );

        const nextCycleId = generateId('cycle');
        const rawNext: RoomCycle = {
          id: nextCycleId,
          roomId: room.id,
          cycleMonth: nextDates.cycleMonth,
          cycleLabel: nextDates.cycleLabel,
          startDate: customDates?.startDate || nextDates.startDate,
          endDate: customDates?.endDate || nextDates.endDate,
          dueDate: customDates?.dueDate || nextDates.dueDate,
          tenantName: updatedRoom.tenantName,
          tenantPhone: updatedRoom.tenantPhone,
          residentsCount: updatedRoom.residentsCount,
          rent: updatedRoom.rent,
          extraFees: updatedRoom.extraFees,
          extraFeesTotal: 0,
          discount: updatedRoom.discount,
          priorDebt: carriedDebt,
          prevElectric: newBaselineElec,
          currElectric: null,
          electricPhotoUri: null,
          electricReadAt: null,
          electricCost: 0,
          electricSummary: '',
          electricBreakdown: [],
          trackWaterMeter: updatedRoom.trackWaterMeter,
          prevWater: newBaselineWater,
          currWater: null,
          waterPhotoUri: null,
          waterReadAt: null,
          waterCost: 0,
          waterDrainageCost: 0,
          waterVatCost: 0,
          waterSummary: '',
          waterBreakdown: [],
          totalAmount: 0,
          paidAmount: 0,
          paidAt: null,
          invoiceSent: false,
          invoiceSentAt: null,
          status: 'open',
          vacatedAt: null,
          notes: '',
          paymentCode: generatePaymentCode(nextCycleId),
        };

        const calcNext = recalculateCycle(rawNext, updatedRoom, prev.account);

        return {
          ...prev,
          rooms: prev.rooms.map((r) => (r.id === room.id ? updatedRoom : r)),
          cycles: [...closedOldCycles, calcNext],
        };
      });

      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      const openedCycle = snap.cycles.find((c) => c.roomId === roomId && c.status === 'open');
      if (openedCycle) {
        await enqueueMutation('open_next_cycle', { roomId, nextCycle: openedCycle });
      }
      return { ok: true, carriedDebt };
    },
    [persist, enqueueMutation, state.cycles, state.rooms]
  );

  const batchOpenNextCycles = useCallback(
    async (houseFilter: string | 'all' | 'unassigned') => {
      const preview = buildBatchRolloverPreview(
        state.rooms,
        state.cycles,
        state.account,
        houseFilter
      );
      if (preview.ready.length === 0) {
        return { openedCount: 0, skippedCount: preview.incomplete.length };
      }

      const nextPairs = preview.ready.map((item) => {
        const nextCycleId = generateId('cycle');
        const built = buildNextCycleFromPrevious(
          item.room,
          item.cycle,
          state.account,
          nextCycleId
        );
        return {
          roomId: item.room.id,
          closedCycleId: item.cycle.id,
          updatedRoom: built.updatedRoom,
          nextCycle: built.nextCycle,
        };
      });

      const closedSet = new Set(nextPairs.map((p) => p.closedCycleId));
      const roomUpdateMap = new Map(nextPairs.map((p) => [p.roomId, p.updatedRoom]));

      const snap = await persist((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => roomUpdateMap.get(r.id) ?? r),
        cycles: [
          ...prev.cycles.map((c) =>
            closedSet.has(c.id) ? { ...c, status: 'closed' as const } : c
          ),
          ...nextPairs.map((p) => p.nextCycle),
        ],
      }));

      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      await enqueueMutation('batch_open_next_cycles', {
        houseId:
          houseFilter !== 'all' && houseFilter !== 'unassigned' ? houseFilter : null,
        items: nextPairs.map((p) => ({ roomId: p.roomId, nextCycle: p.nextCycle })),
      });

      return {
        openedCount: nextPairs.length,
        skippedCount: preview.incomplete.length,
      };
    },
    [persist, enqueueMutation, state.rooms, state.cycles, state.account]
  );

  const batchMarkInvoicesSent = useCallback(
    async (cycleIds: string[]) => {
      if (cycleIds.length === 0) return 0;
      const targetSet = new Set(cycleIds);
      const nowIso = new Date().toISOString();
      const snap = await persist((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) =>
          targetSet.has(c.id) && !c.invoiceSent
            ? { ...c, invoiceSent: true, invoiceSentAt: nowIso }
            : c
        ),
      }));
      for (const c of snap.cycles) {
        if (targetSet.has(c.id)) {
          await enqueueMutation('upsert_cycle', { cycle: c });
        }
      }
      return cycleIds.length;
    },
    [persist, enqueueMutation]
  );

  const assignUnmatchedTransfer = useCallback(
    async (transferId: string, cycleId: string) => {
      const transfer = (state.unmatchedTransfers ?? []).find((t) => t.id === transferId);
      if (!transfer) return;
      const nowIso = new Date().toISOString();
      const entryId = generateId('pay');

      const snap = await persist((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) =>
          c.id === cycleId
            ? {
                ...c,
                paidAmount: c.paidAmount + transfer.amount,
                paidAt: nowIso,
                invoiceSent: true,
              }
            : c
        ),
        unmatchedTransfers: (prev.unmatchedTransfers ?? []).map((t) =>
          t.id === transferId ? { ...t, assignedCycleId: cycleId, assignedAt: nowIso } : t
        ),
      }));

      await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
      await enqueueMutation('assign_unmatched_transfer', {
        transferId,
        cycleId,
        entryId,
        amount: transfer.amount,
        sepayTxId: transfer.sepayTxId,
        referenceCode: transfer.referenceCode,
      });
    },
    [persist, enqueueMutation, state.unmatchedTransfers]
  );

  const dismissUnmatchedTransfer = useCallback(
    async (transferId: string) => {
      await persist((prev) => ({
        ...prev,
        unmatchedTransfers: (prev.unmatchedTransfers ?? []).map((t) =>
          t.id === transferId ? { ...t, dismissed: true } : t
        ),
      }));
      await enqueueMutation('dismiss_unmatched_transfer', { transferId });
    },
    [persist, enqueueMutation]
  );

  const submitFeedback = useCallback(
    async (topic: 'bug' | 'feature' | 'other', content: string) => {
      await persist((prev) => ({
        ...prev,
        feedbacks: [
          {
            id: generateId('fb'),
            topic,
            content: content.trim().slice(0, 2000),
            createdAt: new Date().toISOString(),
          },
          ...prev.feedbacks,
        ],
      }));
    },
    [persist]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback(
    async (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<AppDatabaseState>;
        if (!Array.isArray(parsed.rooms) || !Array.isArray(parsed.houses)) {
          return { ok: false, error: 'Dữ liệu sao lưu không hợp lệ.' };
        }
        const defaults = createInitialDatabaseState();
        const snap = await persist(() => ({
          ...defaults,
          ...parsed,
          account: {
            ...defaults.account,
            ...(parsed.account ?? {}),
            bank: { ...defaults.account.bank, ...(parsed.account?.bank ?? {}) },
            notifications: {
              ...defaults.account.notifications,
              ...(parsed.account?.notifications ?? {}),
            },
            hasCompletedSetup: true,
          },
          houses: parsed.houses ?? [],
          rooms: parsed.rooms ?? [],
          cycles: parsed.cycles ?? [],
          feedbacks: parsed.feedbacks ?? [],
        }));
        await syncScheduledNotifications(snap.account, snap.rooms, snap.cycles);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Dữ liệu JSON không hợp lệ.' };
      }
    },
    [persist]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      isReady,
      state,
      colors,
      selectedHouseId,
      setSelectedHouseId,
      completeSetup,
      seedDemoRooms,
      clearAllRooms,
      deleteAccountAndReset,
      updateAccount,
      refreshUnsentCycleUtilityRates,
      addHouse,
      updateHouse,
      archiveHouse,
      restoreHouse,
      transferRoomToHouse,
      addRoom,
      updateRoom,
      archiveRoom,
      deleteRoomPermanently,
      reletRoom,
      vacateRoom,
      getOpenCycleForRoom,
      saveMeterReading,
      removeMeterPhoto,
      markInvoiceSent,
      recordFullPayment,
      recordPartialPayment,
      openNextRoomCycle,
      batchOpenNextCycles,
      batchMarkInvoicesSent,
      assignUnmatchedTransfer,
      dismissUnmatchedTransfer,
      submitFeedback,
      exportBackupJson,
      importBackupJson,
      cloudSyncing,
      cloudSyncError,
      resyncFromCloud,
      outbox,
      flushOutbox,
      retryOutboxMutation,
      retryAllRejected,
      discardOutboxMutation,
    }),
    [
      isReady,
      cloudSyncing,
      cloudSyncError,
      resyncFromCloud,
      outbox,
      flushOutbox,
      retryOutboxMutation,
      retryAllRejected,
      discardOutboxMutation,
      state,
      colors,
      selectedHouseId,
      completeSetup,
      seedDemoRooms,
      clearAllRooms,
      deleteAccountAndReset,
      updateAccount,
      refreshUnsentCycleUtilityRates,
      addHouse,
      updateHouse,
      archiveHouse,
      restoreHouse,
      transferRoomToHouse,
      addRoom,
      updateRoom,
      archiveRoom,
      deleteRoomPermanently,
      reletRoom,
      vacateRoom,
      getOpenCycleForRoom,
      saveMeterReading,
      removeMeterPhoto,
      markInvoiceSent,
      recordFullPayment,
      recordPartialPayment,
      openNextRoomCycle,
      batchOpenNextCycles,
      batchMarkInvoicesSent,
      assignUnmatchedTransfer,
      dismissUnmatchedTransfer,
      submitFeedback,
      exportBackupJson,
      importBackupJson,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
