import type { RoomCycle } from '@/types/models';

export type AnomalyKind = 'zero_usage' | 'spike';

export interface MeterAnomalyWarning {
  kind: AnomalyKind;
  usage: number;
  meanUsage: number | null;
  message: string;
}

export function getHistoricalUsages(
  cycles: RoomCycle[],
  roomId: string,
  meter: 'electric' | 'water'
): number[] {
  const closed = cycles
    .filter((c) => c.roomId === roomId && c.status === 'closed')
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  const usages: number[] = [];
  for (const c of closed) {
    const curr = meter === 'electric' ? c.currElectric : c.currWater;
    const prev = meter === 'electric' ? c.prevElectric : c.prevWater;
    if (curr !== null && curr >= prev) {
      usages.push(curr - prev);
    }
    if (usages.length >= 3) break;
  }
  return usages;
}

export function checkMeterAnomaly(params: {
  prevReading: number;
  currReading: number | null;
  historicalUsages: number[];
  meterLabel: string;
  unitLabel: string;
}): MeterAnomalyWarning | null {
  const { prevReading, currReading, historicalUsages, meterLabel, unitLabel } = params;
  if (currReading === null || currReading < prevReading) {
    return null;
  }

  const usage = currReading - prevReading;
  if (usage === 0) {
    return {
      kind: 'zero_usage',
      usage: 0,
      meanUsage: null,
      message: `Cảnh báo ${meterLabel}: tiêu thụ bằng 0 ${unitLabel} (không tăng so với kỳ trước).`,
    };
  }

  const sample = historicalUsages.slice(0, 3).filter((u) => u > 0);
  if (sample.length === 0) {
    return null;
  }

  const sum = sample.reduce((acc, v) => acc + v, 0);
  const meanUsage = Math.round(sum / sample.length);
  if (meanUsage > 0 && usage > meanUsage * 2) {
    return {
      kind: 'spike',
      usage,
      meanUsage,
      message: `Cảnh báo ${meterLabel}: tiêu thụ ${usage} ${unitLabel}, vượt 200% trung bình 3 kỳ gần nhất (${meanUsage} ${unitLabel}).`,
    };
  }

  return null;
}
