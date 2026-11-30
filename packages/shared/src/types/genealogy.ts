import { z } from 'zod';

export type Gender = 'male' | 'female' | 'other';
export type SyncStatus = 'synced' | 'pending' | 'conflict';
export type RelationType = 'biological' | 'adopted';
export type MarriageStatus = 'married' | 'divorced' | 'widowed';
export type TreeOrientation = 'vertical' | 'horizontal';
export type FamilyRole = 'owner' | 'editor' | 'viewer';

export interface BaseSyncEntity {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  sync_status: SyncStatus;
}

export interface Family extends BaseSyncEntity {
  name: string;
  origin: string | null;
  description: string | null;
  founder_id: string | null;
}

export interface Branch extends BaseSyncEntity {
  family_id: string;
  name: string;
  branch_order: number;
  parent_branch_id: string | null;
}

export interface Member extends BaseSyncEntity {
  family_id: string;
  branch_id: string | null;
  full_name: string;
  alias: string | null; // Tên húy / Tên tự / Hiệu
  gender: Gender;
  avatar_url: string | null;
  is_alive: boolean;
  generation: number; // Đời thứ mấy (1, 2, 3...)
  birth_order: number | null; // Con thứ mấy (1 = Trưởng, 2 = Thứ...)
  is_eldest: boolean; // Con trưởng / Đích tôn
  birth_date_solar: string | null; // YYYY-MM-DD
  birth_date_lunar: string | null; // DD/MM/YYYY
  death_date_solar: string | null; // YYYY-MM-DD
  death_date_lunar: string | null; // DD/MM (hoặc DD/MM/YYYY)
  is_death_lunar_leap: boolean;
  burial_place: string | null; // Mộ phần / Nghĩa trang
  hometown: string | null; // Nguyên quán
  occupation: string | null;
  biography: string | null;
}

export interface ParentChild extends BaseSyncEntity {
  family_id: string;
  parent_id: string;
  child_id: string;
  relation_type: RelationType;
}

export interface Marriage extends BaseSyncEntity {
  family_id: string;
  partner1_id: string;
  partner2_id: string;
  marriage_order: number; // 1 = Vợ cả, 2 = Vợ hai...
  status: MarriageStatus;
  marriage_date: string | null;
}

export interface NotificationPreference {
  enabled: boolean;
  days_before: number; // Mặc định 7 ngày (1 tuần)
  notify_hour: number; // 0-23, mặc định 8 (08:00 sáng)
  notify_minute: number; // 0-59, mặc định 0
}

export const DEFAULT_NOTIFICATION_PREFERENCE: NotificationPreference = {
  enabled: true,
  days_before: 7,
  notify_hour: 8,
  notify_minute: 0,
};

export const memberInputSchema = z.object({
  full_name: z.string().min(1, 'Vui lòng nhập họ tên'),
  alias: z.string().nullable().optional(),
  gender: z.enum(['male', 'female', 'other']),
  is_alive: z.boolean().default(true),
  generation: z.number().int().min(1).default(1),
  birth_order: z.number().int().min(1).nullable().optional(),
  is_eldest: z.boolean().default(false),
  branch_id: z.string().nullable().optional(),
  birth_date_solar: z.string().nullable().optional(),
  birth_date_lunar: z.string().nullable().optional(),
  death_date_solar: z.string().nullable().optional(),
  death_date_lunar: z.string().nullable().optional(),
  is_death_lunar_leap: z.boolean().default(false),
  burial_place: z.string().nullable().optional(),
  hometown: z.string().nullable().optional(),
  occupation: z.string().nullable().optional(),
  biography: z.string().nullable().optional(),
});

export type MemberInput = z.infer<typeof memberInputSchema>;
