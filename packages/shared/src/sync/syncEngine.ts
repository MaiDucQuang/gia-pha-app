import type { BaseSyncEntity } from '../types/genealogy';

export interface LocalSyncStore<T extends BaseSyncEntity> {
  getPending(): Promise<T[]>;
  upsertMany(items: T[]): Promise<void>;
  markSynced(ids: string[]): Promise<void>;
}

export interface RemoteSyncAdapter<T extends BaseSyncEntity> {
  push(items: T[]): Promise<void>;
  pull(familyId: string, since: string | null): Promise<T[]>;
}

export interface SyncResult {
  pushedCount: number;
  pulledCount: number;
  syncedAt: string;
}

/**
 * Hợp nhất hai bản ghi theo nguyên tắc Last-Write-Wins (LWW) dựa trên updated_at.
 */
export function resolveLwwConflict<T extends BaseSyncEntity>(local: T, remote: T): T {
  const localTime = Date.parse(local.updated_at);
  const remoteTime = Date.parse(remote.updated_at);
  if (Number.isNaN(localTime)) return remote;
  if (Number.isNaN(remoteTime)) return local;
  return remoteTime >= localTime ? remote : local;
}

/**
 * Đồng bộ Offline-first cho một bảng dữ liệu:
 * 1. Đẩy các bản ghi `pending` lên Cloud.
 * 2. Kéo các bản ghi thay đổi từ `lastSyncedAt` về Local.
 */
export async function syncEntityTable<T extends BaseSyncEntity>(
  familyId: string,
  localStore: LocalSyncStore<T>,
  remoteAdapter: RemoteSyncAdapter<T>,
  lastSyncedAt: string | null
): Promise<SyncResult> {
  const pending = await localStore.getPending();
  if (pending.length > 0) {
    await remoteAdapter.push(
      pending.map((item) => ({ ...item, sync_status: 'synced' as const }))
    );
    await localStore.markSynced(pending.map((item) => item.id));
  }

  const remoteChanges = await remoteAdapter.pull(familyId, lastSyncedAt);
  if (remoteChanges.length > 0) {
    await localStore.upsertMany(
      remoteChanges.map((item) => ({ ...item, sync_status: 'synced' as const }))
    );
  }

  return {
    pushedCount: pending.length,
    pulledCount: remoteChanges.length,
    syncedAt: new Date().toISOString(),
  };
}
