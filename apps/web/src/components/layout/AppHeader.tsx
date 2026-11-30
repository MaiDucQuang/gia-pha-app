'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarHeart,
  Cloud,
  CloudOff,
  GitFork,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useGenealogy } from '@/lib/store';
import { AnniversaryBell } from '../notifications/AnniversaryBell';

export function AppHeader() {
  const pathname = usePathname();
  const { family, pendingSyncCount, isSyncing, isCloudConfigured, syncNow } = useGenealogy();
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const handleSync = async () => {
    try {
      const msg = await syncNow();
      setSyncMsg(msg);
      setTimeout(() => setSyncMsg(null), 3500);
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Lỗi đồng bộ');
      setTimeout(() => setSyncMsg(null), 4000);
    }
  };

  const navItems = [
    { href: '/', label: 'Cây Gia Phả', icon: GitFork },
    { href: '/members', label: 'Danh Bạ', icon: Users },
    { href: '/anniversaries', label: 'Lịch Ngày Giỗ', icon: CalendarHeart },
  ];

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-stone-200 bg-white px-4">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-vermilion-600 text-white font-bold">
            GP
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-bold text-stone-900 leading-tight">
              {family?.name ?? 'Gia Phả Việt Nam'}
            </div>
            <div className="text-[11px] text-stone-500 leading-tight">
              {family?.origin ?? 'Offline-first'}
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-vermilion-50 text-vermilion-700'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2">
        {syncMsg && (
          <span className="hidden lg:inline text-xs text-stone-600 bg-stone-100 px-2.5 py-1 rounded-md">
            {syncMsg}
          </span>
        )}

        <button
          type="button"
          onClick={handleSync}
          disabled={isSyncing}
          title={
            isCloudConfigured
              ? 'Đồng bộ dữ liệu lên Cloud'
              : 'Đang chạy Offline (Chưa cấu hình Supabase)'
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          {isSyncing ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-vermilion-600" />
          ) : isCloudConfigured ? (
            <Cloud className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <CloudOff className="h-3.5 w-3.5 text-stone-400" />
          )}
          <span className="hidden sm:inline">
            {pendingSyncCount > 0 ? `Chờ đồng bộ (${pendingSyncCount})` : 'Đã lưu Offline'}
          </span>
        </button>

        <AnniversaryBell />
      </div>
    </header>
  );
}
