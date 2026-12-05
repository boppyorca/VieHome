import type { OutboxMutation, OutboxOpType } from '@/types/models';

export interface OutboxSummary {
  pendingCount: number;
  syncingCount: number;
  rejectedCount: number;
}

export function enqueueOutboxMutation(
  queue: OutboxMutation[],
  opType: OutboxOpType,
  payload: Record<string, unknown>,
  id: string,
  createdAt = new Date().toISOString()
): OutboxMutation[] {
  const next: OutboxMutation = {
    id,
    opType,
    payload,
    status: 'pending',
    attempts: 0,
    lastError: null,
    createdAt,
  };
  return [...queue, next];
}

export function getNextPendingMutation(queue: OutboxMutation[]): OutboxMutation | null {
  for (const item of queue) {
    if (item.status === 'pending') {
      return item;
    }
  }
  return null;
}

export function markMutationSyncing(queue: OutboxMutation[], id: string): OutboxMutation[] {
  return queue.map((item) =>
    item.id === id ? { ...item, status: 'syncing', attempts: item.attempts + 1 } : item
  );
}

export function markMutationPending(
  queue: OutboxMutation[],
  id: string,
  lastError: string | null = null
): OutboxMutation[] {
  return queue.map((item) =>
    item.id === id ? { ...item, status: 'pending', lastError } : item
  );
}

export function markMutationRejected(
  queue: OutboxMutation[],
  id: string,
  errorMsg: string
): OutboxMutation[] {
  return queue.map((item) =>
    item.id === id ? { ...item, status: 'rejected', lastError: errorMsg } : item
  );
}

export function removeMutation(queue: OutboxMutation[], id: string): OutboxMutation[] {
  return queue.filter((item) => item.id !== id);
}

export function retryMutation(queue: OutboxMutation[], id: string): OutboxMutation[] {
  return queue.map((item) =>
    item.id === id ? { ...item, status: 'pending', lastError: null } : item
  );
}

export function retryAllRejectedMutations(queue: OutboxMutation[]): OutboxMutation[] {
  return queue.map((item) =>
    item.status === 'rejected' ? { ...item, status: 'pending', lastError: null } : item
  );
}

export function summarizeOutbox(queue: OutboxMutation[]): OutboxSummary {
  let pendingCount = 0;
  let syncingCount = 0;
  let rejectedCount = 0;
  for (const item of queue) {
    if (item.status === 'pending') pendingCount += 1;
    else if (item.status === 'syncing') syncingCount += 1;
    else if (item.status === 'rejected') rejectedCount += 1;
  }
  return { pendingCount, syncingCount, rejectedCount };
}
