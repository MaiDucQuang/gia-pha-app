import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  Family,
  Marriage,
  Member,
  NotificationPreference,
  ParentChild,
} from '@gia-pha/shared';
import { DEFAULT_NOTIFICATION_PREFERENCE } from '@gia-pha/shared';

export interface AppSettingRow {
  key: string;
  value: unknown;
}

class GenealogyDatabase extends Dexie {
  families!: Table<Family, string>;
  branches!: Table<Branch, string>;
  members!: Table<Member, string>;
  parentChild!: Table<ParentChild, string>;
  marriages!: Table<Marriage, string>;
  settings!: Table<AppSettingRow, string>;

  constructor() {
    super('GiaPhaOfflineDB');
    this.version(1).stores({
      families: 'id, updated_at, sync_status',
      branches: 'id, family_id, updated_at, sync_status',
      members: 'id, family_id, branch_id, generation, updated_at, sync_status',
      parentChild: 'id, family_id, parent_id, child_id, updated_at, sync_status',
      marriages: 'id, family_id, partner1_id, partner2_id, updated_at, sync_status',
      settings: 'key',
    });
  }
}

export const db = new GenealogyDatabase();

export async function ensureSeedData(): Promise<void> {
  // Dọn dữ liệu mẫu cũ nếu chưa từng được người dùng chỉnh sửa
  const oldSample = await db.families.get('fam-nguyen-001');
  if (oldSample && oldSample.updated_at === '2026-01-01T00:00:00.000Z') {
    const sampleMembers = await db.members
      .where('family_id')
      .equals('fam-nguyen-001')
      .toArray();
    const hasUserEdits = sampleMembers.some(
      (m) => m.updated_at !== '2026-01-01T00:00:00.000Z'
    );
    if (!hasUserEdits) {
      await db.transaction(
        'rw',
        [db.families, db.branches, db.members, db.parentChild, db.marriages],
        async () => {
          await db.families.delete('fam-nguyen-001');
          await db.branches.where('family_id').equals('fam-nguyen-001').delete();
          await db.members.where('family_id').equals('fam-nguyen-001').delete();
          await db.parentChild.where('family_id').equals('fam-nguyen-001').delete();
          await db.marriages.where('family_id').equals('fam-nguyen-001').delete();
        }
      );
    }
  }

  const count = await db.families.count();
  if (count > 0) return;

  const now = new Date().toISOString();
  const emptyFamily: Family = {
    id: 'fam-default',
    name: 'Gia phả của tôi',
    origin: null,
    description: null,
    founder_id: null,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    sync_status: 'pending',
  };

  await db.transaction('rw', [db.families, db.settings], async () => {
    await db.families.put(emptyFamily);
    const existingPref = await db.settings.get('notification_pref');
    if (!existingPref) {
      await db.settings.put({
        key: 'notification_pref',
        value: DEFAULT_NOTIFICATION_PREFERENCE,
      });
    }
  });
}

export async function getNotificationPreference(): Promise<NotificationPreference> {
  const row = await db.settings.get('notification_pref');
  if (!row || typeof row.value !== 'object' || row.value === null) {
    return DEFAULT_NOTIFICATION_PREFERENCE;
  }
  return { ...DEFAULT_NOTIFICATION_PREFERENCE, ...(row.value as Partial<NotificationPreference>) };
}

export async function saveNotificationPreference(pref: NotificationPreference): Promise<void> {
  await db.settings.put({ key: 'notification_pref', value: pref });
}
