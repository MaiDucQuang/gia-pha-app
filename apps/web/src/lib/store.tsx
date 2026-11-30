'use client';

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
  db,
  ensureSeedData,
  getNotificationPreference,
  saveNotificationPreference,
} from './db';
import { isSupabaseConfigured, runFullCloudSync } from './supabase';

interface GenealogyContextValue {
  isLoading: boolean;
  family: Family | null;
  branches: Branch[];
  members: Member[];
  parentChild: ParentChild[];
  marriages: Marriage[];
  orientation: TreeOrientation;
  setOrientation: (o: TreeOrientation) => void;
  collapsedIds: Set<string>;
  toggleCollapse: (memberId: string) => void;
  selectedMemberId: string | null;
  setSelectedMemberId: (id: string | null) => void;
  notificationPref: NotificationPreference;
  updateNotificationPref: (pref: NotificationPreference) => Promise<void>;
  upcomingAnniversaries: UpcomingAnniversary[];
  pendingSyncCount: number;
  isSyncing: boolean;
  isCloudConfigured: boolean;
  syncNow: () => Promise<string>;
  addMember: (
    input: MemberInput,
    relation?: { type: 'child_of' | 'spouse_of' | 'parent_of'; targetMemberId: string }
  ) => Promise<Member>;
  updateMember: (memberId: string, patch: Partial<MemberInput>) => Promise<void>;
  deleteMember: (memberId: string) => Promise<void>;
  exportJson: () => string;
  importJson: (raw: string) => Promise<void>;
}

const GenealogyContext = createContext<GenealogyContextValue | null>(null);

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function GenealogyProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [family, setFamily] = useState<Family | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [parentChild, setParentChild] = useState<ParentChild[]>([]);
  const [marriages, setMarriages] = useState<Marriage[]>([]);
  const [orientation, setOrientation] = useState<TreeOrientation>('vertical');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [notificationPref, setNotificationPref] = useState<NotificationPreference>(
    DEFAULT_NOTIFICATION_PREFERENCE
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const reloadFromDb = useCallback(async () => {
    await ensureSeedData();
    const families = await db.families.toArray();
    const activeFamily = families.find((f) => !f.deleted_at) ?? null;
    setFamily(activeFamily);

    if (activeFamily) {
      const [br, mem, pc, mar, pref] = await Promise.all([
        db.branches.where('family_id').equals(activeFamily.id).toArray(),
        db.members.where('family_id').equals(activeFamily.id).toArray(),
        db.parentChild.where('family_id').equals(activeFamily.id).toArray(),
        db.marriages.where('family_id').equals(activeFamily.id).toArray(),
        getNotificationPreference(),
      ]);
      setBranches(br.filter((x) => !x.deleted_at));
      setMembers(mem.filter((x) => !x.deleted_at));
      setParentChild(pc.filter((x) => !x.deleted_at));
      setMarriages(mar.filter((x) => !x.deleted_at));
      setNotificationPref(pref);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void reloadFromDb();
  }, [reloadFromDb]);

  const upcomingAnniversaries = useMemo(() => {
    return getUpcomingAnniversaries(members, new Date(), notificationPref.days_before);
  }, [members, notificationPref.days_before]);

  // Kích hoạt Browser Notification nếu người dùng đã cấp quyền
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !notificationPref.enabled ||
      upcomingAnniversaries.length === 0 ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const notifiedKey = `giapha_notified_${todayKey}`;
    if (sessionStorage.getItem(notifiedKey)) return;

    const first = upcomingAnniversaries[0];
    const whenText = first.daysUntil === 0 ? 'Hôm nay' : `Còn ${first.daysUntil} ngày nữa`;
    new Notification('Nhắc nhở Ngày Giỗ Gia Phả', {
      body: `${whenText}: Giỗ ${first.member.full_name} (${first.lunarDateStr} - DL ${first.nextSolarDateStr})`,
    });
    sessionStorage.setItem(notifiedKey, '1');
  }, [notificationPref.enabled, upcomingAnniversaries]);

  const toggleCollapse = useCallback((memberId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  }, []);

  const updateNotificationPref = useCallback(async (pref: NotificationPreference) => {
    await saveNotificationPreference(pref);
    setNotificationPref(pref);
  }, []);

  const addMember = useCallback(
    async (
      input: MemberInput,
      relation?: { type: 'child_of' | 'spouse_of' | 'parent_of'; targetMemberId: string }
    ): Promise<Member> => {
      if (!family) throw new Error('Chưa có gia phả đang mở');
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

      await db.members.put(newMember);

      if (relation?.type === 'child_of') {
        const pc: ParentChild = {
          id: makeId(),
          family_id: family.id,
          parent_id: relation.targetMemberId,
          child_id: newMember.id,
          relation_type: 'biological',
          created_at: now,
          updated_at: now,
          deleted_at: null,
          sync_status: 'pending',
        };
        await db.parentChild.put(pc);
      } else if (relation?.type === 'parent_of') {
        const target = members.find((m) => m.id === relation.targetMemberId);
        // Nếu người con đang ở Đời 1, tự động đẩy toàn bộ thế hệ hiện tại xuống +1 để Cha/Mẹ thành Đời 1
        if (target && target.generation <= 1) {
          for (const m of members) {
            await db.members.put({
              ...m,
              generation: m.generation + 1,
              updated_at: now,
              sync_status: 'pending',
            });
          }
          newMember.generation = 1;
          await db.members.put(newMember);
        }
        const pc: ParentChild = {
          id: makeId(),
          family_id: family.id,
          parent_id: newMember.id,
          child_id: relation.targetMemberId,
          relation_type: 'biological',
          created_at: now,
          updated_at: now,
          deleted_at: null,
          sync_status: 'pending',
        };
        await db.parentChild.put(pc);
      } else if (relation?.type === 'spouse_of') {
        const existingSpouses = marriages.filter(
          (m) =>
            m.partner1_id === relation.targetMemberId ||
            m.partner2_id === relation.targetMemberId
        );
        const mar: Marriage = {
          id: makeId(),
          family_id: family.id,
          partner1_id: relation.targetMemberId,
          partner2_id: newMember.id,
          marriage_order: existingSpouses.length + 1,
          status: 'married',
          marriage_date: null,
          created_at: now,
          updated_at: now,
          deleted_at: null,
          sync_status: 'pending',
        };
        await db.marriages.put(mar);
      }

      await reloadFromDb();
      return newMember;
    },
    [family, marriages, reloadFromDb]
  );

  const updateMember = useCallback(
    async (memberId: string, patch: Partial<MemberInput>) => {
      const existing = await db.members.get(memberId);
      if (!existing) return;
      await db.members.put({
        ...existing,
        ...patch,
        updated_at: new Date().toISOString(),
        sync_status: 'pending',
      });
      await reloadFromDb();
    },
    [reloadFromDb]
  );

  const deleteMember = useCallback(
    async (memberId: string) => {
      const now = new Date().toISOString();
      const existing = await db.members.get(memberId);
      if (existing) {
        await db.members.put({
          ...existing,
          deleted_at: now,
          updated_at: now,
          sync_status: 'pending',
        });
      }
      if (selectedMemberId === memberId) {
        setSelectedMemberId(null);
      }
      await reloadFromDb();
    },
    [reloadFromDb, selectedMemberId]
  );

  const pendingSyncCount = useMemo(() => {
    const mCount = members.filter((m) => m.sync_status === 'pending').length;
    const pcCount = parentChild.filter((p) => p.sync_status === 'pending').length;
    const marCount = marriages.filter((m) => m.sync_status === 'pending').length;
    return mCount + pcCount + marCount;
  }, [members, parentChild, marriages]);

  const syncNow = useCallback(async () => {
    if (!family) return 'Không có gia phả để đồng bộ.';
    setIsSyncing(true);
    try {
      const res = await runFullCloudSync(family.id);
      await reloadFromDb();
      return `Đồng bộ thành công: đẩy ${res.pushed} mục, nhận ${res.pulled} mục.`;
    } finally {
      setIsSyncing(false);
    }
  }, [family, reloadFromDb]);

  const exportJson = useCallback(() => {
    return JSON.stringify({ family, branches, members, parentChild, marriages }, null, 2);
  }, [family, branches, members, parentChild, marriages]);

  const importJson = useCallback(
    async (raw: string) => {
      const parsed = JSON.parse(raw);
      if (!parsed.family || !Array.isArray(parsed.members)) {
        throw new Error('File JSON gia phả không hợp lệ');
      }
      await db.transaction(
        'rw',
        [db.families, db.branches, db.members, db.parentChild, db.marriages],
        async () => {
          await db.families.put(parsed.family);
          if (Array.isArray(parsed.branches)) await db.branches.bulkPut(parsed.branches);
          await db.members.bulkPut(parsed.members);
          if (Array.isArray(parsed.parentChild)) await db.parentChild.bulkPut(parsed.parentChild);
          if (Array.isArray(parsed.marriages)) await db.marriages.bulkPut(parsed.marriages);
        }
      );
      await reloadFromDb();
    },
    [reloadFromDb]
  );

  return (
    <GenealogyContext.Provider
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
        selectedMemberId,
        setSelectedMemberId,
        notificationPref,
        updateNotificationPref,
        upcomingAnniversaries,
        pendingSyncCount,
        isSyncing,
        isCloudConfigured: isSupabaseConfigured,
        syncNow,
        addMember,
        updateMember,
        deleteMember,
        exportJson,
        importJson,
      }}
    >
      {children}
    </GenealogyContext.Provider>
  );
}

export function useGenealogy(): GenealogyContextValue {
  const ctx = useContext(GenealogyContext);
  if (!ctx) throw new Error('useGenealogy phải được dùng bên trong GenealogyProvider');
  return ctx;
}
