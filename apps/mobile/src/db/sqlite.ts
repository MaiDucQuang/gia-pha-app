import * as SQLite from 'expo-sqlite';
import type {
  Branch,
  Family,
  Marriage,
  Member,
  NotificationPreference,
  ParentChild,
} from '@gia-pha/shared';
import { DEFAULT_NOTIFICATION_PREFERENCE } from '@gia-pha/shared';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync('giapha_offline.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS families (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      origin TEXT,
      description TEXT,
      founder_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      name TEXT NOT NULL,
      branch_order INTEGER NOT NULL,
      parent_branch_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      branch_id TEXT,
      full_name TEXT NOT NULL,
      alias TEXT,
      gender TEXT NOT NULL,
      avatar_url TEXT,
      is_alive INTEGER NOT NULL,
      generation INTEGER NOT NULL,
      birth_order INTEGER,
      is_eldest INTEGER NOT NULL,
      birth_date_solar TEXT,
      birth_date_lunar TEXT,
      death_date_solar TEXT,
      death_date_lunar TEXT,
      is_death_lunar_leap INTEGER NOT NULL,
      burial_place TEXT,
      hometown TEXT,
      occupation TEXT,
      biography TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS parent_child (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      parent_id TEXT NOT NULL,
      child_id TEXT NOT NULL,
      relation_type TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS marriages (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      partner1_id TEXT NOT NULL,
      partner2_id TEXT NOT NULL,
      marriage_order INTEGER NOT NULL,
      status TEXT NOT NULL,
      marriage_date TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const row = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM families');
  if (!row || row.cnt === 0) {
    const now = new Date().toISOString();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO families (id, name, origin, description, founder_id, created_at, updated_at, deleted_at, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ['fam-default', 'Gia phả của tôi', null, null, null, now, now, null, 'pending']
      );

      await db.runAsync(
        `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
        ['notification_pref', JSON.stringify(DEFAULT_NOTIFICATION_PREFERENCE)]
      );
    });
  }

  dbInstance = db;
  return db;
}

export async function upsertMemberRow(db: SQLite.SQLiteDatabase, m: Member): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO members (
      id, family_id, branch_id, full_name, alias, gender, avatar_url,
      is_alive, generation, birth_order, is_eldest,
      birth_date_solar, birth_date_lunar, death_date_solar, death_date_lunar, is_death_lunar_leap,
      burial_place, hometown, occupation, biography,
      created_at, updated_at, deleted_at, sync_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      m.id,
      m.family_id,
      m.branch_id,
      m.full_name,
      m.alias,
      m.gender,
      m.avatar_url,
      m.is_alive ? 1 : 0,
      m.generation,
      m.birth_order,
      m.is_eldest ? 1 : 0,
      m.birth_date_solar,
      m.birth_date_lunar,
      m.death_date_solar,
      m.death_date_lunar,
      m.is_death_lunar_leap ? 1 : 0,
      m.burial_place,
      m.hometown,
      m.occupation,
      m.biography,
      m.created_at,
      m.updated_at,
      m.deleted_at,
      m.sync_status,
    ]
  );
}

export function mapSqliteMemberRow(row: Record<string, unknown>): Member {
  return {
    ...(row as unknown as Member),
    is_alive: Boolean(row.is_alive),
    is_eldest: Boolean(row.is_eldest),
    is_death_lunar_leap: Boolean(row.is_death_lunar_leap),
  };
}

export async function loadNotificationPrefFromSqlite(
  db: SQLite.SQLiteDatabase
): Promise<NotificationPreference> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['notification_pref']
  );
  if (!row) return DEFAULT_NOTIFICATION_PREFERENCE;
  try {
    return { ...DEFAULT_NOTIFICATION_PREFERENCE, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCE;
  }
}

export async function saveNotificationPrefToSqlite(
  db: SQLite.SQLiteDatabase,
  pref: NotificationPreference
): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    'notification_pref',
    JSON.stringify(pref),
  ]);
}
