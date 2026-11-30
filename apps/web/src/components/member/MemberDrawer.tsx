'use client';

import React, { useEffect, useState } from 'react';
import { Trash2, UserPlus, X } from 'lucide-react';
import type { Gender, Member, MemberInput } from '@gia-pha/shared';
import { useGenealogy } from '@/lib/store';

interface MemberDrawerProps {
  mode:
    | { kind: 'view'; memberId: string }
    | {
        kind: 'create';
        relationType: 'child_of' | 'spouse_of' | 'parent_of' | 'root';
        targetMember?: Member;
      }
    | null;
  onClose: () => void;
}

const EMPTY_FORM: MemberInput = {
  full_name: '',
  alias: '',
  gender: 'male',
  is_alive: true,
  generation: 1,
  birth_order: 1,
  is_eldest: false,
  branch_id: null,
  birth_date_solar: '',
  birth_date_lunar: '',
  death_date_solar: '',
  death_date_lunar: '',
  is_death_lunar_leap: false,
  burial_place: '',
  hometown: '',
  occupation: '',
  biography: '',
};

export function MemberDrawer({ mode, onClose }: MemberDrawerProps) {
  const { members, branches, addMember, updateMember, deleteMember } = useGenealogy();
  const [form, setForm] = useState<MemberInput>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const existingMember =
    mode?.kind === 'view' ? members.find((m) => m.id === mode.memberId) ?? null : null;

  useEffect(() => {
    setError(null);
    if (!mode) return;
    if (mode.kind === 'view' && existingMember) {
      setForm({
        full_name: existingMember.full_name,
        alias: existingMember.alias ?? '',
        gender: existingMember.gender,
        is_alive: existingMember.is_alive,
        generation: existingMember.generation,
        birth_order: existingMember.birth_order ?? 1,
        is_eldest: existingMember.is_eldest,
        branch_id: existingMember.branch_id ?? null,
        birth_date_solar: existingMember.birth_date_solar ?? '',
        birth_date_lunar: existingMember.birth_date_lunar ?? '',
        death_date_solar: existingMember.death_date_solar ?? '',
        death_date_lunar: existingMember.death_date_lunar ?? '',
        is_death_lunar_leap: existingMember.is_death_lunar_leap,
        burial_place: existingMember.burial_place ?? '',
        hometown: existingMember.hometown ?? '',
        occupation: existingMember.occupation ?? '',
        biography: existingMember.biography ?? '',
      });
    } else if (mode.kind === 'create') {
      const target = mode.targetMember;
      const defaultGen =
        mode.relationType === 'child_of' && target
          ? target.generation + 1
          : mode.relationType === 'parent_of' && target
            ? Math.max(1, target.generation - 1)
            : target?.generation ?? 1;
      const defaultGender: Gender =
        mode.relationType === 'spouse_of' && target
          ? target.gender === 'male'
            ? 'female'
            : 'male'
          : 'male';

      setForm({
        ...EMPTY_FORM,
        generation: defaultGen,
        gender: defaultGender,
        branch_id: target?.branch_id ?? branches[0]?.id ?? null,
        hometown: target?.hometown ?? '',
      });
    }
  }, [mode, existingMember, branches]);

  if (!mode) return null;

  const title =
    mode.kind === 'view'
      ? 'Thông tin thành viên'
      : mode.relationType === 'child_of'
        ? `Thêm Con của ${mode.targetMember?.full_name ?? ''}`
        : mode.relationType === 'parent_of'
          ? `Thêm Cha/Mẹ của ${mode.targetMember?.full_name ?? ''}`
          : mode.relationType === 'spouse_of'
            ? `Thêm Vợ/Chồng của ${mode.targetMember?.full_name ?? ''}`
            : 'Thêm Thủy tổ';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setError('Vui lòng nhập họ tên.');
      return;
    }
    setSaving(true);
    try {
      const cleaned: MemberInput = {
        ...form,
        full_name: form.full_name.trim(),
        alias: form.alias?.trim() || null,
        birth_date_solar: form.birth_date_solar?.trim() || null,
        birth_date_lunar: form.birth_date_lunar?.trim() || null,
        death_date_solar: form.is_alive ? null : form.death_date_solar?.trim() || null,
        death_date_lunar: form.is_alive ? null : form.death_date_lunar?.trim() || null,
        burial_place: form.is_alive ? null : form.burial_place?.trim() || null,
        hometown: form.hometown?.trim() || null,
        occupation: form.occupation?.trim() || null,
        biography: form.biography?.trim() || null,
      };

      if (mode.kind === 'view' && existingMember) {
        await updateMember(existingMember.id, cleaned);
      } else if (mode.kind === 'create') {
        await addMember(
          cleaned,
          mode.relationType !== 'root' && mode.targetMember
            ? { type: mode.relationType, targetMemberId: mode.targetMember.id }
            : undefined
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi lưu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
            <UserPlus className="h-5 w-5 text-vermilion-600" />
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Họ và tên <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Ví dụ: Nguyễn Văn An"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Tên húy / Tự / Hiệu
              </label>
              <input
                type="text"
                value={form.alias ?? ''}
                onChange={(e) => setForm({ ...form, alias: e.target.value })}
                placeholder="Cụ Phúc..."
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Giới tính</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              >
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
                <option value="other">Khác</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Đời thứ</label>
              <input
                type="number"
                min={1}
                value={form.generation}
                onChange={(e) =>
                  setForm({ ...form, generation: Number.parseInt(e.target.value || '1', 10) })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Con thứ</label>
              <input
                type="number"
                min={1}
                value={form.birth_order ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    birth_order: e.target.value ? Number.parseInt(e.target.value, 10) : null,
                  })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_eldest}
                  onChange={(e) => setForm({ ...form, is_eldest: e.target.checked })}
                  className="rounded border-stone-300 text-vermilion-600 focus:ring-vermilion-600"
                />
                Con trưởng
              </label>
            </div>
          </div>

          {branches.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Chi / Phái</label>
              <select
                value={form.branch_id ?? ''}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value || null })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              >
                <option value="">-- Chưa phân chi --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Ngày sinh (Dương lịch)
              </label>
              <input
                type="date"
                value={form.birth_date_solar ?? ''}
                onChange={(e) => setForm({ ...form, birth_date_solar: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_alive}
                  onChange={(e) => setForm({ ...form, is_alive: e.target.checked })}
                  className="rounded border-stone-300 text-vermilion-600"
                />
                Hiện còn sống
              </label>
            </div>
          </div>

          {!form.is_alive && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Thông tin Ngày giỗ & Mộ phần
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Ngày giỗ Âm lịch (DD/MM)
                  </label>
                  <input
                    type="text"
                    value={form.death_date_lunar ?? ''}
                    onChange={(e) => setForm({ ...form, death_date_lunar: e.target.value })}
                    placeholder="VD: 25/10"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm focus:border-vermilion-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Ngày mất (Dương lịch)
                  </label>
                  <input
                    type="date"
                    value={form.death_date_solar ?? ''}
                    onChange={(e) => setForm({ ...form, death_date_solar: e.target.value })}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm focus:border-vermilion-600 focus:outline-none"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_death_lunar_leap}
                  onChange={(e) =>
                    setForm({ ...form, is_death_lunar_leap: e.target.checked })
                  }
                  className="rounded border-stone-300 text-vermilion-600"
                />
                Tháng nhuận Âm lịch
              </label>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Mộ phần</label>
                <input
                  type="text"
                  value={form.burial_place ?? ''}
                  onChange={(e) => setForm({ ...form, burial_place: e.target.value })}
                  placeholder="Nghĩa trang / Xứ đồng..."
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm focus:border-vermilion-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Nguyên quán</label>
              <input
                type="text"
                value={form.hometown ?? ''}
                onChange={(e) => setForm({ ...form, hometown: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Nghề nghiệp</label>
              <input
                type="text"
                value={form.occupation ?? ''}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Tiểu sử / Ghi chú công đức
            </label>
            <textarea
              rows={3}
              value={form.biography ?? ''}
              onChange={(e) => setForm({ ...form, biography: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-vermilion-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-200">
            {mode.kind === 'view' && existingMember ? (
              <button
                type="button"
                onClick={async () => {
                  if (confirm(`Xóa thành viên "${existingMember.full_name}" khỏi cây gia phả?`)) {
                    await deleteMember(existingMember.id);
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Xóa
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-vermilion-600 px-4 py-2 text-sm font-medium text-white hover:bg-vermilion-700 disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
