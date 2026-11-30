'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Download, Search, Upload, Users } from 'lucide-react';
import { useGenealogy } from '@/lib/store';
import { MemberDrawer } from '@/components/member/MemberDrawer';

export default function MembersPage() {
  const {
    members,
    branches,
    selectedMemberId,
    setSelectedMemberId,
    exportJson,
    importJson,
  } = useGenealogy();
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);

  const generations = useMemo(() => {
    const set = new Set(members.map((m) => m.generation));
    return Array.from(set).sort((a, b) => a - b);
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => {
        if (genFilter && m.generation !== Number.parseInt(genFilter, 10)) return false;
        if (!q) return true;
        return (
          m.full_name.toLowerCase().includes(q) ||
          (m.alias && m.alias.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.generation - b.generation || (a.birth_order ?? 99) - (b.birth_order ?? 99));
  }, [members, search, genFilter]);

  const handleDownloadJson = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sao-luu-gia-pha-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importJson(text);
    alert('Khôi phục dữ liệu gia phả thành công!');
  };

  return (
    <div className="h-full overflow-y-auto bg-parchment p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
              <Users className="h-6 w-6 text-vermilion-600" />
              Danh bạ Thành viên ({members.length})
            </h1>
            <p className="text-sm text-stone-500">
              Tra cứu thông tin chi tiết theo Đời, Chi/Phái và sao lưu dữ liệu gia phả.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              <Download className="h-4 w-4" />
              Sao lưu JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              <Upload className="h-4 w-4" />
              Nhập JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleUploadJson}
              className="hidden"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo họ tên hoặc tên húy..."
              className="h-10 w-full rounded-lg border border-stone-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-vermilion-600"
            />
          </div>

          <select
            value={genFilter}
            onChange={(e) => setGenFilter(e.target.value)}
            className="h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-700 outline-none"
          >
            <option value="">Tất cả các Đời</option>
            {generations.map((g) => (
              <option key={g} value={g}>
                Đời thứ {g}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Họ và tên</th>
                <th className="px-4 py-3">Đời</th>
                <th className="px-4 py-3">Chi / Phái</th>
                <th className="px-4 py-3">Ngày giỗ ÂL</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((m) => {
                const branchName = branches.find((b) => b.id === m.branch_id)?.name ?? '—';
                return (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedMemberId(m.id)}
                    className="cursor-pointer hover:bg-amber-50/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-stone-900">{m.full_name}</div>
                      {m.alias && <div className="text-xs text-stone-500">Húy: {m.alias}</div>}
                    </td>
                    <td className="px-4 py-3">Đời {m.generation}</td>
                    <td className="px-4 py-3 text-stone-600">{branchName}</td>
                    <td className="px-4 py-3 font-medium text-vermilion-700">
                      {!m.is_alive && m.death_date_lunar ? `${m.death_date_lunar} ÂL` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {m.is_alive ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Còn sống
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                          Đã mất
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <MemberDrawer
        mode={selectedMemberId ? { kind: 'view', memberId: selectedMemberId } : null}
        onClose={() => setSelectedMemberId(null)}
      />
    </div>
  );
}
