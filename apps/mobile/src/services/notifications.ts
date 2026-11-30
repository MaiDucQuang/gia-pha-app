import * as Notifications from 'expo-notifications';
import type { Member, NotificationPreference } from '@gia-pha/shared';
import { getUpcomingAnniversaries } from '@gia-pha/shared';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Lên lịch thông báo cục bộ (Offline) cho các ngày giỗ Âm lịch trong năm tới.
 * Thông báo sẽ được kích hoạt trước `pref.days_before` ngày (mặc định 7 ngày = 1 tuần).
 */
export async function scheduleAnniversaryNotifications(
  members: Member[],
  pref: NotificationPreference
): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!pref.enabled) return 0;

  const granted = await requestNotificationPermissions();
  if (!granted) return 0;

  const now = new Date();
  const upcomingYear = getUpcomingAnniversaries(members, now, 366);
  let scheduledCount = 0;

  for (const item of upcomingYear) {
    const targetDate = new Date(
      item.nextSolarDate.year,
      item.nextSolarDate.month - 1,
      item.nextSolarDate.day,
      pref.notify_hour,
      pref.notify_minute,
      0
    );

    const notifyDate = new Date(targetDate.getTime() - pref.days_before * 24 * 60 * 60 * 1000);
    if (notifyDate.getTime() <= now.getTime()) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Nhắc ngày giỗ (còn ${pref.days_before} ngày)`,
        body: `Giỗ ${item.member.full_name} vào ngày ${item.lunarDateStr} (Dương lịch: ${item.nextSolarDateStr})`,
        data: { memberId: item.member.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notifyDate,
      },
    });
    scheduledCount += 1;
  }

  return scheduledCount;
}
