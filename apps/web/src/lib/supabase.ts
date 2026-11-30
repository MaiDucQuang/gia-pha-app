import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { BaseSyncEntity, RemoteSyncAdapter } from '@gia-pha/shared';
import { syncEntityTable } from '@gia-pha/shared';
import type { Table } from 'dexie';
import { db } from './db';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseKey);
  }
  return client;
}

function makeDexieStore<T extends BaseSyncEntity>(table: Table<T, string>) {
  return {
    getPending: () => table.where('sync_status').equals('pending').toArray(),
    upsertMany: async (items: T[]) => {
      await table.bulkPut(items);
    },
    markSynced: async (ids: string[]) => {
      await table.where('id').anyOf(ids).modify((obj) => {
        obj.sync_status = 'synced';
      });
    },
  };
}

function makeSupabaseAdapter<T extends BaseSyncEntity>(
  sb: SupabaseClient,
  tableName: string
): RemoteSyncAdapter<T> {
  return {
    push: async (items: T[]) => {
      const payload = items.map(({ sync_status: _ignored, ...rest }) => rest) as Record<
        string,
        unknown
      >[];
      const { error } = await sb.from(tableName).upsert(payload, { onConflict: 'id' });
      if (error) throw error;
    },
    pull: async (familyId: string, since: string | null) => {
      let query = sb.from(tableName).select('*').eq('family_id', familyId);
      if (since) {
        query = query.gt('updated_at', since);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as T[];
    },
  };
}

export async function runFullCloudSync(familyId: string): Promise<{ pushed: number; pulled: number }> {
  const sb = getSupabaseClient();
  if (!sb) {
    throw new Error('Chưa cấu hình Supabase (.env.local). Dữ liệu vẫn đang lưu an toàn Offline.');
  }

  const setting = await db.settings.get(`last_sync_${familyId}`);
  const lastSyncedAt = (setting?.value as string | undefined) ?? null;

  const r1 = await syncEntityTable(
    familyId,
    makeDexieStore(db.branches),
    makeSupabaseAdapter(sb, 'branches'),
    lastSyncedAt
  );
  const r2 = await syncEntityTable(
    familyId,
    makeDexieStore(db.members),
    makeSupabaseAdapter(sb, 'members'),
    lastSyncedAt
  );
  const r3 = await syncEntityTable(
    familyId,
    makeDexieStore(db.parentChild),
    makeSupabaseAdapter(sb, 'parent_child'),
    lastSyncedAt
  );
  const r4 = await syncEntityTable(
    familyId,
    makeDexieStore(db.marriages),
    makeSupabaseAdapter(sb, 'marriages'),
    lastSyncedAt
  );

  await db.settings.put({
    key: `last_sync_${familyId}`,
    value: new Date().toISOString(),
  });

  return {
    pushed: r1.pushedCount + r2.pushedCount + r3.pushedCount + r4.pushedCount,
    pulled: r1.pulledCount + r2.pulledCount + r3.pulledCount + r4.pulledCount,
  };
}
