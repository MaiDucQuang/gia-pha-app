import { describe, expect, it } from 'vitest';
import {
  getUpcomingAnniversaries,
  lunarToSolar,
  solarToLunar,
} from '../src/utils/lunarCalendar';
import { createSampleFamilyData } from '../src/seed/sampleFamily';

describe('lunarCalendar', () => {
  it('chuyển đổi chính xác Dương lịch <-> Âm lịch (Tết 2026)', () => {
    // Mùng 1 Tết Bính Ngọ 2026 là 17/02/2026 Dương lịch
    const lunar = solarToLunar(17, 2, 2026);
    expect(lunar.day).toBe(1);
    expect(lunar.month).toBe(1);
    expect(lunar.year).toBe(2026);
    expect(lunar.isLeap).toBe(false);

    const solar = lunarToSolar(1, 1, 2026, false);
    expect(solar).toEqual({ day: 17, month: 2, year: 2026 });
  });

  it('lọc đúng các ngày giỗ sắp tới trong khoảng 7 ngày (1 tuần)', () => {
    const { members } = createSampleFamilyData();
    // Cụ Nguyễn Văn Tổ có ngày giỗ 25/10 ÂL.
    // Kiểm tra ngày 20/10 ÂL năm 2026 (tương ứng Dương lịch 29/11/2026)
    const refSolar = lunarToSolar(20, 10, 2026, false);
    const refDate = new Date(refSolar.year, refSolar.month - 1, refSolar.day);

    const upcoming7 = getUpcomingAnniversaries(members, refDate, 7);
    expect(upcoming7.length).toBe(1);
    expect(upcoming7[0].member.id).toBe('mem-1');
    expect(upcoming7[0].daysUntil).toBe(5);

    // Nếu khoảng nhắc là 3 ngày thì chưa tới hạn
    const upcoming3 = getUpcomingAnniversaries(members, refDate, 3);
    expect(upcoming3.length).toBe(0);
  });
});
