'use client';

import React, { useMemo } from 'react';
import { Bell, CalendarHeart } from 'lucide-react';
import { getUpcomingAnniversaries } from '@gia-pha/shared';
import { useGenealogy } from '@/lib/store';

export default function AnniversariesPage() {
  const { members, notificationPref, updateNotificationPref } = useGenealogy();

  // Hiển thị tất cả ngày giỗ trong 365 ngày tới
  const allAnniversaries = useMemo(() => {
    return getUpcomingAnniversaries(members, new Date(), 366);
  }, [members]);

  return (
    <div className="h-full overflow-y-auto bg-parchment p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
              <CalendarHeart className="h-6 w-6 text-vermilion-600" />
              Lịch Ngày Giỗ Âm Lịch
            </h1>
            <p className="text-sm text-stone-500">
              Tự động quy đổi ngày giỗ Âm lịch sang Dương lịch hàng năm và nhắc trước{' '}
              <strong>{notificationPref.days_before} ngày</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 shadow-sm">
            <Bell className="h-4 w-4 text-vermilion-600" />
            <span className="text-sm text-stone-700">Thông báo trước:</span>
            <select
              value={notificationPref.days_before}
              onChange={(e) =>
                updateNotificationPref({
                  ...notificationPref,
                  days_before: Number.parseInt(e.target.value, 10),
                })
              }
              className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-sm font-medium text-stone-800"
            >
              <option value={1}>1 ngày</option>
              <option value={3}>3 ngày</option>
              <option value={7}>1 tuần (7 ngày)</option>
              <option value={14}>2 tuần (14 ngày)</option>
              <option value={30}>1 tháng (30 ngày)</option>
            </select>
          </div>
        </div>

        {allAnniversaries.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-stone-500">
            Chưa có thành viên nào được ghi nhận ngày giỗ Âm lịch.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {allAnniversaries.map((item) => {
              const isSoon = item.daysUntil <= notificationPref.days_before;
              return (
                <div
                  key={item.member.id}
                  className={`flex items-center justify-between rounded-xl border p-4 shadow-sm ${
                    isSoon
                      ? 'border-amber-300 bg-amber-50/70'
                      : 'border-stone-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium text-stone-500">
                      Đời {item.member.generation}
                      {item.member.alias ? ` · ${item.member.alias}` : ''}
                    </div>
                    <div className="text-base font-bold text-stone-900">
                      {item.member.full_name}
                    </div>
                    <div className="mt-1 text-sm text-stone-700">
                      <span className="font-semibold text-vermilion-700">
                        {item.lunarDateStr}
                      </span>{' '}
                      · Dương lịch: <strong>{item.nextSolarDateStr}</strong>
                    </div>
                    {item.member.burial_place && (
                      <div className="mt-1 text-xs text-stone-500">
                        Mộ phần: {item.member.burial_place}
                      </div>
                    )}
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                        isSoon
                          ? 'bg-vermilion-600 text-white'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {item.daysUntil === 0
                        ? 'Hôm nay'
                        : `Còn ${item.daysUntil} ngày`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
