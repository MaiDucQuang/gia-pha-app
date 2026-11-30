import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  Branch,
  Family,
  Marriage,
  Member,
  MemberInput,
  NotificationPreference,
  ParentChild,
  TreeOrientation,
  UpcomingAnniversary,
} from '@gia-pha/shared';
import {
  DEFAULT_NOTIFICATION_PREFERENCE,
  getUpcomingAnniversaries,
} from '@gia-pha/shared';
import {
  getDb,
  loadNotificationPrefFromSqlite,
  mapSqliteMemberRow,
  saveNotificationPrefToSqlite,
  upsertMemberRow,
} from '../db/sqlite';
import { scheduleAnniversaryNotifications } from '../services/notifications';

interface MobileGenealogyContextValue {
  isLoading: boolean;
  family: Family | null;
  branches: Branch[];
  members: Member[];
  parentChild: ParentChild[];
  marriages: Marriage[];
  orientation: TreeOrientation;
  setOrientation: (o: TreeOrientation) => void;
  collapsedIds: Set<string>;
  toggleCollapse: (id: string) => void;
  notificationPref: NotificationPreference;
  updateNotificationPref: (pref: NotificationPreference) => Promise<void>;
  upcomingAnniversaries: UpcomingAnniversary[];
  addMember: (
    input: MemberInput,
    relation?: { type: 'child_of' | 'spouse_of'; targetMemberId: string }
  ) => Promise<void>;
  updateMember: (memberId: string, patch: Partial<MemberInput>) => Promise<void>;
  deleteMember: (memberId: string) => Promise<void>;
}

const MobileGenealogyContext = createContext<MobileGenealogyContextValue | null>(null);

function makeId(): string {
  return `mob-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function MobileGenealogyProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [family, setFamily] = useState<Family | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [parentChild, setParentChild] = useState<ParentChild[]>([]);
  const [marriages, setMarriages] = useState<Marriage[]>([]);
  const [orientation, setOrientation] = useState<TreeOrientation>('vertical');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [notificationPref, setNotificationPref] = useState<NotificationPreference>(
    DEFAULT_NOTIFICATION_PREFERENCE
  );

  const reload = useCallback(async () => {
    const db = await getDb();
    const fam = await db.getFirstAsync<Family>(
      'SELECT * FROM families WHERE deleted_at IS NULL LIMIT 1'
    );
    setFamily(fam ?? null);

    if (fam) {
      const [br, memRows, pc, mar, pref] = await Promise.all([
        db.getAllAsync<Branch>(
          'SELECT * FROM branches WHERE family_id = ? AND deleted_at IS NULL',
          [fam.id]
        ),
        db.getAllAsync<Record<string, unknown>>(
          'SELECT * FROM members WHERE family_id = ? AND deleted_at IS NULL',
          [fam.id]
        ),
        db.getAllAsync<ParentChild>(
          'SELECT * FROM parent_child WHERE family_id = ? AND deleted_at IS NULL',
          [fam.id]
        ),
        db.getAllAsync<Marriage>(
          'SELECT * FROM marriages WHERE family_id = ? AND deleted_at IS NULL',
          [fam.id]
        ),
        loadNotificationPrefFromSqlite(db),
      ]);

      const mappedMembers = memRows.map(mapSqliteMemberRow);
      setBranches(br);
      setMembers(mappedMembers);
      setParentChild(pc);
      setMarriages(mar);
      setNotificationPref(pref);

      void scheduleAnniversaryNotifications(mappedMembers, pref);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const upcomingAnniversaries = useMemo(
    () => getUpcomingAnniversaries(members, new Date(), notificationPref.days_before),
    [members, notificationPref.days_before]
  );

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const updateNotificationPref = useCallback(
    async (pref: NotificationPreference) => {
      const db = await getDb();
      await saveNotificationPrefToSqlite(db, pref);
      setNotificationPref(pref);
      await scheduleAnniversaryNotifications(members, pref);
    },
    [members]
  );

  const addMember = useCallback(
    async (
      input: MemberInput,
      relation?: { type: 'child_of' | 'spouse_of'; targetMemberId: string }
    ) => {
      if (!family) return;
      const db = await getDb();
      const now = new Date().toISOString();

      const newMember: Member = {
        id: makeId(),
        family_id: family.id,
        branch_id: input.branch_id ?? null,
        full_name: input.full_name,
        alias: input.alias ?? null,
        gender: input.gender,
        avatar_url: null,
        is_alive: input.is_alive,
        generation: input.generation,
        birth_order: input.birth_order ?? null,
        is_eldest: input.is_eldest,
        birth_date_solar: input.birth_date_solar ?? null,
        birth_date_lunar: input.birth_date_lunar ?? null,
        death_date_solar: input.death_date_solar ?? null,
        death_date_lunar: input.death_date_lunar ?? null,
        is_death_lunar_leap: input.is_death_lunar_leap,
        burial_place: input.burial_place ?? null,
        hometown: input.hometown ?? null,
        occupation: input.occupation ?? null,
        biography: input.biography ?? null,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        sync_status: 'pending',
      };

      await upsertMemberRow(db, newMember);

      if (relation?.type === 'child_of') {
        await db.runAsync(
          `INSERT INTO parent_child (id, family_id, parent_id, child_id, relation_type, created_at, updated_at, deleted_at, sync_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [makeId(), family.id, relation.targetMemberId, newMember.id, 'biological', now, now, null, 'pending']
        );
      } else if (relation?.type === 'spouse_of') {
        await db.runAsync(
          `INSERT INTO marriages (id, family_id, partner1_id, partner2_id, marriage_order, status, marriage_date, created_at, updated_at, deleted_at, sync_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [makeId(), family.id, relation.targetMemberId, newMember.id, 1, 'married', null, now, now, null, 'pending']
        );
      }

      await reload();
    },
    [family, reload]
  );

  const updateMember = useCallback(
    async (memberId: string, patch: Partial<MemberInput>) => {
      const existing = members.find((m) => m.id === memberId);
      if (!existing) return;
      const db = await getDb();
      await upsertMemberRow(db, {
        ...existing,
        ...patch,
        updated_at: new Date().toISOString(),
        sync_status: 'pending',
      });
      await reload();
    },
    [members, reload]
  );

  const deleteMember = useCallback(
    async (memberId: string) => {
      const db = await getDb();
      await db.runAsync(
        'UPDATE members SET deleted_at = ?, updated_at = ?, sync_status = ? WHERE id = ?',
        [new Date().toISOString(), new Date().toISOString(), 'pending', memberId]
      );
      await reload();
    },
    [reload]
  );

  return (
    <MobileGenealogyContext.Provider
      value={{
        isLoading,
        family,
        branches,
        members,
        parentChild,
        marriages,
        orientation,
        setOrientation,
        collapsedIds,
        toggleCollapse,
        notificationPref,
        updateNotificationPref,
        upcomingAnniversaries,
        addMember,
        updateMember,
        deleteMember,
      }}
    >
      {children}
    </MobileGenealogyContext.Provider>
  );
}

export function useMobileGenealogy(): MobileGenealogyContextValue {
  const ctx = useContext(MobileGenealogyContext);
  if (!ctx) throw new Error('useMobileGenealogy phải dùng bên trong MobileGenealogyProvider');
  return ctx;
}
