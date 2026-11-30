import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Member } from '@gia-pha/shared';
import { useMobileGenealogy } from '../../src/store/GenealogyContext';
import { MobileTreeCanvas } from '../../src/components/MobileTreeCanvas';
import { MemberModal } from '../../src/components/MemberModal';

export default function TreeScreen() {
  const { isLoading, family, orientation, setOrientation } = useMobileGenealogy();
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#9E2A2B" />
        <Text style={styles.loadingText}>Đang tải cây gia phả...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text numberOfLines={1} style={styles.familyTitle}>
          {family?.name ?? 'Gia phả'}
        </Text>
        <Pressable
          style={styles.orientBtn}
          onPress={() =>
            setOrientation(orientation === 'vertical' ? 'horizontal' : 'vertical')
          }
        >
          <Text style={styles.orientText}>
            {orientation === 'vertical' ? 'Cây dọc' : 'Cây ngang'}
          </Text>
        </Pressable>
      </View>

      <MobileTreeCanvas onSelectMember={(m) => setSelectedMember(m)} />

      <MemberModal
        visible={Boolean(selectedMember)}
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF7F2' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAF7F2' },
  loadingText: { marginTop: 10, color: '#57534E' },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7E5E4',
  },
  familyTitle: { fontSize: 15, fontWeight: '700', color: '#1C1917', flex: 1 },
  orientBtn: {
    backgroundColor: '#FDF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  orientText: { fontSize: 12, fontWeight: '600', color: '#9E2A2B' },
});
