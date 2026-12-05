import {
  AccountSettings,
  AppDatabaseState,
  House,
  Room,
  RoomCycle,
} from '@/types/models';
import { buildCycleDatesForMonth, generateId } from './format';
import {
  DEFAULT_EVN5_TIERS,
  DEFAULT_EVN6_TIERS,
  DEFAULT_HANOI_WATER_TIERS,
  DEFAULT_HCMC_WATER_TIERS,
  recalculateCycle,
} from './pricing';

export function createDefaultAccountSettings(): AccountSettings {
  const trialEnd = new Date();
  trialEnd.setMonth(trialEnd.getMonth() + 3);

  return {
    displayName: 'Chủ trọ',
    email: '',
    zaloPhone: '',
    language: 'vi',
    theme: 'light',
    hasCompletedSetup: false,
    skipDemoSeed: false,
    isPro: true,
    trialEndsAt: trialEnd.toISOString(),

    bank: {
      bankBin: '970436',
      bankAccountNumber: '',
      bankAccountName: '',
    },

    electricPricing: 'fixed',
    electricRate: 3500,
    electricTier3Rate: 3050,
    electricPerCapita: false,
    evn5Tiers: DEFAULT_EVN5_TIERS.map((t) => ({ ...t })),
    evn6Tiers: DEFAULT_EVN6_TIERS.map((t) => ({ ...t })),

    waterPricing: 'per_m3',
    waterRate: 18000,
    flatWaterFee: 100000,
    hcmcWaterTiers: DEFAULT_HCMC_WATER_TIERS.map((t) => ({ ...t })),
    hanoiWaterTiers: DEFAULT_HANOI_WATER_TIERS.map((t) => ({ ...t })),
    drainagePercent: 0,
    waterVatPercent: 0,
    drainageVatPercent: 0,

    notifications: {
      enabled: true,
      hour: 9,
      minute: 0,
      meterReminder: true,
      collectReminder: true,
      contractReminder: true,
    },
  };
}

const DEMO_TENANTS = [
  { name: 'anh Sơn', phone: '0901234101', residents: 2 },
  { name: 'anh Tuấn', phone: '0901234102', residents: 2 },
  { name: 'anh Đạt', phone: '0901234103', residents: 1 },
  { name: 'chị Mai', phone: '0901234104', residents: 2 },
  { name: 'chị Thảo', phone: '0901234105', residents: 3 },
  { name: 'chị Trang', phone: '0901234106', residents: 1 },
  { name: 'chị Vy', phone: '0901234107', residents: 2 },
  { name: 'chị Loan', phone: '0901234108', residents: 2 },
  { name: 'anh Dũng', phone: '0901234109', residents: 3 },
  { name: 'chị Yến', phone: '0901234110', residents: 1 },
  { name: 'chị Hoa', phone: '0901234111', residents: 2 },
  { name: 'chị Ngọc', phone: '0901234112', residents: 2 },
  { name: 'chị Hạnh', phone: '0901234113', residents: 1 },
  { name: 'chị Lan', phone: '0901234114', residents: 2 },
  { name: 'chị Linh', phone: '0901234115', residents: 2 },
  { name: 'anh Minh', phone: '0901234116', residents: 2 },
  { name: 'anh Khoa', phone: '0901234117', residents: 1 },
];

/**
 * Create the 20-room demo dataset matching Phiếu Trọ's "20 phòng demo".
 */
export function buildDemoSeedData(existingAccount?: AccountSettings): {
  houses: House[];
  rooms: Room[];
  cycles: RoomCycle[];
  account: AccountSettings;
} {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;

  const account: AccountSettings = {
    ...(existingAccount ?? createDefaultAccountSettings()),
    hasCompletedSetup: true,
    bank:
      existingAccount?.bank.bankAccountNumber.trim()
        ? existingAccount.bank
        : {
            bankBin: '970436',
            bankAccountNumber: '1029384756',
            bankAccountName: 'NGUYEN VAN CHU TRO',
          },
  };

  const house1: House = {
    id: generateId('house'),
    name: 'Nhà trọ Hẻm 12',
    address: '12/8 Nguyễn Văn Đậu, Bình Thạnh, TP.HCM',
    archived: false,
    useCustomBank: false,
    bankOverride: { bankBin: '970436', bankAccountNumber: '', bankAccountName: '' },
    createdAt: now.toISOString(),
  };

  const house2: House = {
    id: generateId('house'),
    name: 'Dãy trọ Gò Vấp',
    address: '45 Quang Trung, Phường 10, Gò Vấp, TP.HCM',
    archived: false,
    useCustomBank: false,
    bankOverride: { bankBin: '970422', bankAccountNumber: '', bankAccountName: '' },
    createdAt: now.toISOString(),
  };

  const houses = [house1, house2];
  const rooms: Room[] = [];
  const cycles: RoomCycle[] = [];

  for (let i = 0; i < 20; i++) {
    const isHouse1 = i < 12;
    const houseId = isHouse1 ? house1.id : house2.id;
    const localIdx = isHouse1 ? i : i - 12;
    const floor = Math.floor(localIdx / 4) + 1;
    const numOnFloor = (localIdx % 4) + 1;
    const roomCode = `P${floor}0${numOnFloor}`;

    // Make 3 rooms vacant (indices 3, 11, 18)
    const isVacant = i === 3 || i === 11 || i === 18;
    const tenant = isVacant ? null : DEMO_TENANTS[i % DEMO_TENANTS.length];
    const rent = isHouse1 ? 3200000 + (floor - 1) * 300000 : 2800000 + (floor - 1) * 200000;

    // Contract expiry variations: expiring soon, expired, valid
    let contractUntil: string | null = null;
    if (!isVacant) {
      const d = new Date(now);
      if (i === 2) {
        d.setDate(d.getDate() + 12); // Expiring soon
      } else if (i === 7) {
        d.setDate(d.getDate() - 5); // Expired
      } else {
        d.setMonth(d.getMonth() + 6 + (i % 6));
      }
      contractUntil = d.toISOString().slice(0, 10);
    }

    const baseElec = 1200 + i * 85;
    const baseWater = 60 + i * 7;

    const extraFees = [
      { id: generateId('fee'), label: 'Rác & Wifi', amount: 100000 },
      { id: generateId('fee'), label: 'Gửi xe', amount: (tenant?.residents ?? 1) * 80000 },
    ];

    const room: Room = {
      id: generateId('room'),
      houseId,
      roomCode,
      floor,
      photoUri: null,
      notes: i % 2 === 0 ? 'Có gác lửng, máy lạnh Daikin 1.5HP mới lắp' : 'Cửa sổ thoáng, có kệ bếp',
      status: isVacant ? 'vacant' : 'occupied',
      tenantName: tenant?.name ?? '',
      tenantPhone: tenant?.phone ?? '',
      residentsCount: tenant?.residents ?? 1,
      contractUntil,
      deposit: rent,
      depositReturnedAt: null,
      rent,
      extraFees,
      discount: 0,
      meterDay: 28,
      collectDay: 5,
      prevElectric: baseElec,
      prevWater: baseWater,
      trackWaterMeter: true,
      useCustomElectricPricing: false,
      electricPricingOverride: 'fixed',
      electricRateOverride: 3500,
      useCustomWaterPricing: false,
      waterPricingOverride: 'per_m3',
      waterRateOverride: 18000,
      flatWaterFeeOverride: 100000,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    rooms.push(room);

    if (isVacant || !tenant) continue;

    // Create 2 historical closed cycles for revenue report
    let runningElec = baseElec - 190;
    let runningWater = baseWater - 14;
    for (let mOffset = 2; mOffset >= 1; mOffset--) {
      const histDate = new Date(curYear, curMonth - 1 - mOffset, 1);
      const y = histDate.getFullYear();
      const m = histDate.getMonth() + 1;
      const dates = buildCycleDatesForMonth(y, m, room.collectDay);
      const nextElec = runningElec + 80 + (i % 5) * 12;
      const nextWater = runningWater + 5 + (i % 4);

      const rawHist: RoomCycle = {
        id: generateId('cycle'),
        roomId: room.id,
        ...dates,
        tenantName: tenant.name,
        tenantPhone: tenant.phone,
        residentsCount: tenant.residents,
        rent: room.rent,
        extraFees: room.extraFees,
        extraFeesTotal: 0,
        discount: 0,
        priorDebt: 0,
        prevElectric: runningElec,
        currElectric: nextElec,
        electricPhotoUri: null,
        electricReadAt: `${dates.cycleMonth}-28T09:00:00.000Z`,
        electricCost: 0,
        electricSummary: '',
        electricBreakdown: [],
        trackWaterMeter: true,
        prevWater: runningWater,
        currWater: nextWater,
        waterPhotoUri: null,
        waterReadAt: `${dates.cycleMonth}-28T09:00:00.000Z`,
        waterCost: 0,
        waterDrainageCost: 0,
        waterVatCost: 0,
        waterSummary: '',
        waterBreakdown: [],
        totalAmount: 0,
        paidAmount: 0,
        paidAt: `${dates.cycleMonth}-05T14:30:00.000Z`,
        invoiceSent: true,
        invoiceSentAt: `${dates.cycleMonth}-28T10:00:00.000Z`,
        status: 'closed',
        vacatedAt: null,
        notes: '',
      };
      const calcHist = recalculateCycle(rawHist, room, account);
      calcHist.paidAmount = calcHist.totalAmount;
      cycles.push(calcHist);
      runningElec = nextElec;
      runningWater = nextWater;
    }

    // Current open cycle with realistic state mix:
    // - i % 4 === 0: pending meter (chờ chốt)
    // - i % 4 === 1: meter recorded, invoice NOT sent yet (chưa gửi)
    // - i % 4 === 2: invoice sent, partial payment or unpaid (chưa thu / đóng 1 phần)
    // - i % 4 === 3: paid in full (đã thu đủ)
    room.prevElectric = runningElec;
    room.prevWater = runningWater;

    const curDates = buildCycleDatesForMonth(curYear, curMonth, room.collectDay);
    const hasMeter = i % 4 !== 0;
    const curElec = hasMeter ? runningElec + 95 + (i % 6) * 10 : null;
    const curWater = hasMeter ? runningWater + 6 + (i % 3) * 2 : null;
    const priorDebt = i === 5 ? 350000 : 0;

    const rawCur: RoomCycle = {
      id: generateId('cycle'),
      roomId: room.id,
      ...curDates,
      tenantName: tenant.name,
      tenantPhone: tenant.phone,
      residentsCount: tenant.residents,
      rent: room.rent,
      extraFees: room.extraFees,
      extraFeesTotal: 0,
      discount: 0,
      priorDebt,
      prevElectric: runningElec,
      currElectric: curElec,
      electricPhotoUri: null,
      electricReadAt: hasMeter ? now.toISOString() : null,
      electricCost: 0,
      electricSummary: '',
      electricBreakdown: [],
      trackWaterMeter: true,
      prevWater: runningWater,
      currWater: curWater,
      waterPhotoUri: null,
      waterReadAt: hasMeter ? now.toISOString() : null,
      waterCost: 0,
      waterDrainageCost: 0,
      waterVatCost: 0,
      waterSummary: '',
      waterBreakdown: [],
      totalAmount: 0,
      paidAmount: 0,
      paidAt: null,
      invoiceSent: hasMeter && i % 4 >= 2,
      invoiceSentAt: hasMeter && i % 4 >= 2 ? now.toISOString() : null,
      status: 'open',
      vacatedAt: null,
      notes: '',
    };

    const calcCur = recalculateCycle(rawCur, room, account);
    if (i % 4 === 3) {
      calcCur.paidAmount = calcCur.totalAmount;
      calcCur.paidAt = now.toISOString();
    } else if (i === 6 || i === 14) {
      calcCur.paidAmount = 2000000;
      calcCur.paidAt = now.toISOString();
    }
    cycles.push(calcCur);
  }

  return { houses, rooms, cycles, account };
}

export function createInitialDatabaseState(): AppDatabaseState {
  return {
    version: 1,
    account: createDefaultAccountSettings(),
    houses: [],
    rooms: [],
    cycles: [],
    paymentEntries: [],
    unmatchedTransfers: [],
    feedbacks: [],
    pendingSyncCount: 0,
    lastSyncedAt: new Date().toISOString(),
  };
}
