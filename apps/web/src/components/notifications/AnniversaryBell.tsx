'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, Calendar, Check } from 'lucide-react';
import { useGenealogy } from '@/lib/store';

export function AnniversaryBell() {
  const { upcomingAnniversaries, notificationPref, updateNotificationPref } = useGenealogy();
  const [open, setOpen] = useState(false);

  const requestBrowserPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      await Notification.requestPermission();
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
        title="Nhắc nhở ngày giỗ"
      >
        <Bell className="h-4 w-4" />
        {upcomingAnniversaries.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vermilion-600 px-1 text-[10px] font-bold text-white">
            {upcomingAnniversaries.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-xl border border-stone-200 bg-white p-3 shadow-xl z-50">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2 mb-2">
            <span className="text-sm font-bold text-stone-900">
              Ngày giỗ sắp tới ({notificationPref.days_before} ngày)
            </span>
            <select
              value={notificationPref.days_before}
              onChange={(e) =>
                updateNotificationPref({
                  ...notificationPref,
                  days_before: Number.parseInt(e.target.value, 10),
                })
              }
              className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-xs text-stone-700"
            >
              <option value={1}>Trước 1 ngày</option>
              <option value={3}>Trước 3 ngày</option>
              <option value={7}>Trước 1 tuần</option>
              <option value={14}>Trước 2 tuần</option>
              <option value={30}>Trước 1 tháng</option>
            </select>
          </div>

          {upcomingAnniversaries.length === 0 ? (
            <p className="py-4 text-center text-xs text-stone-500">
              Không có ngày giỗ nào trong {notificationPref.days_before} ngày tới.
            </p>
          ) : (
            <ul className="max-h-60 space-y-2 overflow-y-auto">
              {upcomingAnniversaries.map((item) => (
                <li
                  key={item.member.id}
                  className="flex items-start justify-between gap-2 rounded-lg bg-amber-50/70 p-2 text-xs border border-amber-100"
                >
                  <div>
                    <div className="font-semibold text-stone-900">{item.member.full_name}</div>
                    <div className="text-stone-600">
                      {item.lunarDateStr} · DL {item.nextSolarDateStr}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-vermilion-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {item.daysUntil === 0 ? 'Hôm nay' : `Còn ${item.daysUntil} ngày`}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2">
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="inline-flex items-center gap-1 text-xs font-medium text-vermilion-600 hover:underline"
            >
              <Check className="h-3.5 w-3.5" />
              Bật thông báo trình duyệt
            </button>
            <Link
              href="/anniversaries"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 hover:underline"
            >
              <Calendar className="h-3.5 w-3.5" />
              Xem tất cả
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
