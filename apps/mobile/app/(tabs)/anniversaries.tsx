import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { getUpcomingAnniversaries } from '@gia-pha/shared';
import { useMobileGenealogy } from '../../src/store/GenealogyContext';

const LEAD_OPTIONS = [1, 3, 7, 14, 30];

export default function AnniversariesScreen() {
  const { members, notificationPref, updateNotificationPref } = useMobileGenealogy();

  const allAnniversaries = useMemo(
    () => getUpcomingAnniversaries(members, new Date(), 366),
    [members]
  );

  return (
    <View style={styles.container}>
      <View style={styles.prefCard}>
        <View style={styles.prefRow}>
          <Text style={styles.prefTitle}>Nhắc thông báo ngày giỗ (Offline)</Text>
          <Switch
            value={notificationPref.enabled}
            onValueChange={(enabled) =>
              void updateNotificationPref({ ...notificationPref, enabled })
            }
          />
        </View>
        <Text style={styles.prefSub}>Báo trước ngày giỗ:</Text>
        <View style={styles.chipRow}>
          {LEAD_OPTIONS.map((days) => {
            const active = notificationPref.days_before === days;
            return (
              <Pressable
                key={days}
                onPress={() =>
                  void updateNotificationPref({ ...notificationPref, days_before: days })
                }
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {days === 7 ? '1 tuần' : `${days} ngày`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={allAnniversaries}
        keyExtractor={(item) => item.member.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isSoon = item.daysUntil <= notificationPref.days_before;
          return (
            <View style={[styles.card, isSoon && styles.cardSoon]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.member.full_name}</Text>
                <Text style={styles.meta}>
                  {item.lunarDateStr} · DL {item.nextSolarDateStr}
                </Text>
              </View>
              <View style={[styles.badge, isSoon && styles.badgeSoon]}>
                <Text style={[styles.badgeText, isSoon && styles.badgeTextSoon]}>
                  {item.daysUntil === 0 ? 'Hôm nay' : `Còn ${item.daysUntil} ngày`}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF7F2', padding: 14 },
  prefCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prefTitle: { fontSize: 15, fontWeight: '700', color: '#1C1917' },
  prefSub: { fontSize: 12, color: '#78716C', marginTop: 8, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F5F5F4',
  },
  chipActive: { backgroundColor: '#9E2A2B' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#44403C' },
  chipTextActive: { color: '#FFFFFF' },
  list: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  cardSoon: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  name: { fontSize: 15, fontWeight: '700', color: '#1C1917' },
  meta: { fontSize: 12, color: '#57534E', marginTop: 3 },
  badge: {
    backgroundColor: '#F5F5F4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  badgeSoon: { backgroundColor: '#9E2A2B' },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#44403C' },
  badgeTextSoon: { color: '#FFFFFF' },
});
