import { describe, expect, it } from 'vitest';
import {
  enqueueOutboxMutation,
  getNextPendingMutation,
  markMutationRejected,
  markMutationSyncing,
  removeMutation,
  retryAllRejectedMutations,
  retryMutation,
  summarizeOutbox,
} from '@/utils/outboxQueue';
import type { OutboxMutation } from '@/types/models';

describe('outboxQueue', () => {
  it('enqueues mutations in FIFO order and picks next pending', () => {
    let q: OutboxMutation[] = [];
    q = enqueueOutboxMutation(q, 'upsert_house', { id: 'h1' }, 'm1', '2026-12-01T00:00:00Z');
    q = enqueueOutboxMutation(q, 'upsert_room', { id: 'r1' }, 'm2', '2026-12-01T00:00:01Z');

    expect(q.map((m) => m.id)).toEqual(['m1', 'm2']);
    expect(getNextPendingMutation(q)?.id).toBe('m1');
  });

  it('does not let a rejected mutation block subsequent pending mutations', () => {
    let q: OutboxMutation[] = [];
    q = enqueueOutboxMutation(q, 'open_next_cycle', { roomId: 'r1' }, 'm1');
    q = enqueueOutboxMutation(q, 'upsert_room', { id: 'r2' }, 'm2');

    q = markMutationSyncing(q, 'm1');
    q = markMutationRejected(q, 'm1', 'METER_INCOMPLETE');

    const next = getNextPendingMutation(q);
    expect(next?.id).toBe('m2');
    expect(summarizeOutbox(q)).toEqual({
      pendingCount: 1,
      syncingCount: 0,
      rejectedCount: 1,
    });
  });

  it('supports retry and discard on rejected mutations', () => {
    let q: OutboxMutation[] = [];
    q = enqueueOutboxMutation(q, 'upsert_cycle', { id: 'c1' }, 'm1');
    q = enqueueOutboxMutation(q, 'upsert_cycle', { id: 'c2' }, 'm2');
    q = markMutationRejected(q, 'm1', 'Network error');
    q = markMutationRejected(q, 'm2', 'Constraint error');

    q = retryMutation(q, 'm1');
    expect(q.find((m) => m.id === 'm1')?.status).toBe('pending');
    expect(q.find((m) => m.id === 'm2')?.status).toBe('rejected');

    q = removeMutation(q, 'm2');
    expect(q.map((m) => m.id)).toEqual(['m1']);

    q = markMutationRejected(q, 'm1', 'Retry again');
    q = retryAllRejectedMutations(q);
    expect(q[0].status).toBe('pending');
    expect(q[0].lastError).toBeNull();
  });
});
