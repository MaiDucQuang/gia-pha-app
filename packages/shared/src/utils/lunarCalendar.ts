import type { Member } from '../types/genealogy';

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  isLeap: boolean;
}

export interface SolarDate {
  day: number;
  month: number;
  year: number;
}

export interface UpcomingAnniversary {
  member: Member;
  lunarDay: number;
  lunarMonth: number;
  isLeap: boolean;
  lunarDateStr: string;
  nextSolarDate: SolarDate;
  nextSolarDateStr: string;
  daysUntil: number;
}

const PI = Math.PI;
const VN_TIMEZONE = 7;

function intPart(value: number): number {
  return Math.floor(value);
}

/**
 * Chuyển ngày Dương lịch sang Julian Day Number.
 */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = intPart((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    intPart((153 * m + 2) / 5) +
    365 * y +
    intPart(y / 4) -
    intPart(y / 100) +
    intPart(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + intPart((153 * m + 2) / 5) + 365 * y + intPart(y / 4) - 32083;
  }
  return jd;
}

/**
 * Chuyển Julian Day Number sang ngày Dương lịch.
 */
export function jdToDate(jd: number): SolarDate {
  let a: number;
  let b: number;
  let c: number;
  if (jd > 2299160) {
    a = jd + 32044;
    b = intPart((4 * a + 3) / 146097);
    c = a - intPart((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = intPart((4 * c + 3) / 1461);
  const e = c - intPart((1461 * d) / 4);
  const m = intPart((5 * e + 2) / 153);
  const day = e - intPart((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * intPart(m / 10);
  const year = b * 100 + d - 4800 + intPart(m / 10);
  return { day, month, year };
}

function getNewMoonDay(k: number, timeZone: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  const JdNew = Jd1 + C1 - deltat;
  return intPart(JdNew + 0.5 + timeZone / 24);
}

function getSunLongitude(jdn: number, timeZone: number): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  L = L * dr;
  L = L - PI * 2 * intPart(L / (PI * 2));
  return intPart((L / PI) * 6);
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = intPart(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = intPart((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Chuyển Dương lịch sang Âm lịch Việt Nam (GMT+7).
 */
export function solarToLunar(dd: number, mm: number, yy: number): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = intPart((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, VN_TIMEZONE);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, VN_TIMEZONE);
  }
  let a11 = getLunarMonth11(yy, VN_TIMEZONE);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, VN_TIMEZONE);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, VN_TIMEZONE);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = intPart((monthStart - a11) / 29);
  let isLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, VN_TIMEZONE);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        isLeap = true;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth = lunarMonth - 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }
  return { day: lunarDay, month: lunarMonth, year: lunarYear, isLeap };
}

/**
 * Chuyển Âm lịch Việt Nam (GMT+7) sang Dương lịch.
 */
export function lunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeap = false
): SolarDate {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, VN_TIMEZONE);
    b11 = getLunarMonth11(lunarYear, VN_TIMEZONE);
  } else {
    a11 = getLunarMonth11(lunarYear, VN_TIMEZONE);
    b11 = getLunarMonth11(lunarYear + 1, VN_TIMEZONE);
  }
  let off = lunarMonth - 11;
  if (off < 0) {
    off += 12;
  }
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, VN_TIMEZONE);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) {
      leapMonth += 12;
    }
    if (isLeap && lunarMonth !== leapMonth) {
      // Năm này không có tháng nhuận tương ứng -> fallback về tháng thường
      return lunarToSolar(lunarDay, lunarMonth, lunarYear, false);
    } else if (isLeap || off >= leapOff) {
      off += 1;
    }
  }
  const k = intPart(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  const monthStart = getNewMoonDay(k + off, VN_TIMEZONE);
  return jdToDate(monthStart + lunarDay - 1);
}

/**
 * Parse chuỗi ngày âm lịch "DD/MM" hoặc "DD/MM/YYYY".
 */
export function parseLunarDayMonth(lunarStr: string | null): { day: number; month: number } | null {
  if (!lunarStr) return null;
  const parts = lunarStr.trim().split('/');
  if (parts.length < 2) return null;
  const day = Number.parseInt(parts[0], 10);
  const month = Number.parseInt(parts[1], 10);
  if (Number.isNaN(day) || Number.isNaN(month) || day < 1 || day > 30 || month < 1 || month > 12) {
    return null;
  }
  return { day, month };
}

export function formatSolarDate(date: SolarDate): string {
  const dd = String(date.day).padStart(2, '0');
  const mm = String(date.month).padStart(2, '0');
  return `${dd}/${mm}/${date.year}`;
}

/**
 * Tìm ngày Dương lịch kế tiếp của một ngày giỗ Âm lịch tính từ referenceDate.
 */
export function getNextAnniversarySolarDate(
  lunarDay: number,
  lunarMonth: number,
  isLeap: boolean,
  referenceDate: Date = new Date()
): { solarDate: SolarDate; daysUntil: number } {
  const refJd = jdFromDate(
    referenceDate.getDate(),
    referenceDate.getMonth() + 1,
    referenceDate.getFullYear()
  );
  const currentLunar = solarToLunar(
    referenceDate.getDate(),
    referenceDate.getMonth() + 1,
    referenceDate.getFullYear()
  );

  // Thử năm âm lịch hiện tại trước, nếu đã qua thì lấy năm âm lịch tiếp theo
  for (const candidateYear of [currentLunar.year, currentLunar.year + 1]) {
    const solar = lunarToSolar(lunarDay, lunarMonth, candidateYear, isLeap);
    const targetJd = jdFromDate(solar.day, solar.month, solar.year);
    if (targetJd >= refJd) {
      return {
        solarDate: solar,
        daysUntil: targetJd - refJd,
      };
    }
  }

  const fallback = lunarToSolar(lunarDay, lunarMonth, currentLunar.year + 1, isLeap);
  return {
    solarDate: fallback,
    daysUntil: jdFromDate(fallback.day, fallback.month, fallback.year) - refJd,
  };
}

/**
 * Lọc danh sách ngày giỗ sắp tới trong khoảng `daysAhead` ngày (mặc định 7 ngày = 1 tuần).
 */
export function getUpcomingAnniversaries(
  members: Member[],
  referenceDate: Date = new Date(),
  daysAhead = 7
): UpcomingAnniversary[] {
  const results: UpcomingAnniversary[] = [];

  for (const member of members) {
    if (member.deleted_at || member.is_alive) continue;
    const parsed = parseLunarDayMonth(member.death_date_lunar);
    if (!parsed) continue;

    const { solarDate, daysUntil } = getNextAnniversarySolarDate(
      parsed.day,
      parsed.month,
      member.is_death_lunar_leap,
      referenceDate
    );

    if (daysUntil <= daysAhead) {
      const dd = String(parsed.day).padStart(2, '0');
      const mm = String(parsed.month).padStart(2, '0');
      results.push({
        member,
        lunarDay: parsed.day,
        lunarMonth: parsed.month,
        isLeap: member.is_death_lunar_leap,
        lunarDateStr: `${dd}/${mm} ÂL${member.is_death_lunar_leap ? ' (Nhuận)' : ''}`,
        nextSolarDate: solarDate,
        nextSolarDateStr: formatSolarDate(solarDate),
        daysUntil,
      });
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil);
}
