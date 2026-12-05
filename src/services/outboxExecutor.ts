import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AccountSettings,
  House,
  OutboxMutation,
  Room,
  RoomCycle,
} from '@/types/models';
import {
  serializeCycleRow,
  serializeHouseRow,
  serializeRoomRow,
} from '@/services/cloudSync';

export interface OutboxExecutionResult {
  ok: boolean;
  retryable: boolean;
  errorMessage: string | null;
}

function isNetworkLikeError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('network') ||
    lower.includes('fetch') ||
    lower.includes('timeout') ||
    lower.includes('abort') ||
    lower.includes('offline')
  );
}

export async function executeOutboxMutation(
  client: SupabaseClient,
  userId: string,
  mutation: OutboxMutation
): Promise<OutboxExecutionResult> {
  try {
    const p = mutation.payload;

    switch (mutation.opType) {
      case 'upsert_profile': {
        const account = p.account as AccountSettings;
        const { error } = await client.from('landlord_profiles').upsert(
          {
            user_id: userId,
            settings: account,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'upsert_house': {
        const house = p.house as House;
        const { error } = await client
          .from('houses')
          .upsert(serializeHouseRow(house, userId), { onConflict: 'id' });
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'delete_house': {
        const houseId = String(p.houseId ?? '');
        const { error } = await client
          .from('houses')
          .delete()
          .eq('id', houseId)
          .eq('user_id', userId);
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'upsert_room': {
        const room = p.room as Room;
        const { error } = await client
          .from('rooms')
          .upsert(serializeRoomRow(room, userId), { onConflict: 'id' });
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'delete_room': {
        const roomId = String(p.roomId ?? '');
        const { error } = await client
          .from('rooms')
          .delete()
          .eq('id', roomId)
          .eq('user_id', userId);
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'upsert_cycle': {
        const cycle = p.cycle as RoomCycle;
        const { error } = await client
          .from('room_cycles')
          .upsert(serializeCycleRow(cycle, userId), { onConflict: 'id' });
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'open_next_cycle': {
        const roomId = String(p.roomId ?? '');
        const nextCycle = p.nextCycle as RoomCycle;
        const { error } = await client.rpc('open_next_room_cycle', {
          p_room_id: roomId,
          p_next_cycle: nextCycle,
        });
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'batch_open_next_cycles': {
        const houseId = (p.houseId as string | null) ?? null;
        const items = p.items as { roomId: string; nextCycle: RoomCycle }[];
        const { error } = await client.rpc('batch_open_next_cycles', {
          p_house_id: houseId,
          p_next_cycles: items,
        });
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'add_payment_entry': {
        const { error } = await client.rpc('add_payment_entry', {
          p_entry_id: String(p.entryId ?? ''),
          p_cycle_id: String(p.cycleId ?? ''),
          p_amount: Number(p.amount ?? 0),
          p_source: String(p.source ?? 'manual'),
          p_sepay_tx_id: typeof p.sepayTxId === 'number' ? p.sepayTxId : null,
          p_reference_code: typeof p.referenceCode === 'string' ? p.referenceCode : null,
          p_note: String(p.note ?? ''),
          p_paid_at: String(p.paidAt ?? new Date().toISOString()),
        });
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'assign_unmatched_transfer': {
        const transferId = String(p.transferId ?? '');
        const cycleId = String(p.cycleId ?? '');
        const entryId = String(p.entryId ?? '');
        const amount = Number(p.amount ?? 0);
        const sepayTxId = typeof p.sepayTxId === 'number' ? p.sepayTxId : null;
        const referenceCode = typeof p.referenceCode === 'string' ? p.referenceCode : null;

        const { error: payErr } = await client.rpc('add_payment_entry', {
          p_entry_id: entryId,
          p_cycle_id: cycleId,
          p_amount: amount,
          p_source: 'unmatched_assigned',
          p_sepay_tx_id: sepayTxId,
          p_reference_code: referenceCode,
          p_note: 'Gán từ hộp thư chuyển khoản chưa khớp',
          p_paid_at: new Date().toISOString(),
        });
        if (payErr) {
          return { ok: false, retryable: isNetworkLikeError(payErr.message), errorMessage: payErr.message };
        }

        const { error: updErr } = await client
          .from('unmatched_bank_transfers')
          .update({
            assigned_cycle_id: cycleId,
            assigned_at: new Date().toISOString(),
          })
          .eq('id', transferId)
          .eq('user_id', userId);
        if (updErr) {
          return { ok: false, retryable: isNetworkLikeError(updErr.message), errorMessage: updErr.message };
        }
        return { ok: true, retryable: false, errorMessage: null };
      }

      case 'dismiss_unmatched_transfer': {
        const transferId = String(p.transferId ?? '');
        const { error } = await client
          .from('unmatched_bank_transfers')
          .update({ dismissed: true })
          .eq('id', transferId)
          .eq('user_id', userId);
        if (error) return { ok: false, retryable: isNetworkLikeError(error.message), errorMessage: error.message };
        return { ok: true, retryable: false, errorMessage: null };
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Lỗi không xác định khi đồng bộ';
    return { ok: false, retryable: isNetworkLikeError(msg), errorMessage: msg };
  }
}
