import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Member } from '@gia-pha/shared';
import { useMobileGenealogy } from '../../src/store/GenealogyContext';
import { MemberModal } from '../../src/components/MemberModal';

export default function MembersScreen() {
  const { members } = useMobileGenealogy();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Member | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => !q || m.full_name.toLowerCase().includes(q))
      .sort((a, b) => a.generation - b.generation);
  }, [members, search]);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        value={search}
        onChangeText={setSearch}
        placeholder="Tìm thành viên theo tên..."
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => setSelected(item)}>
            <View>
              <Text style={styles.name}>{item.full_name}</Text>
              <Text style={styles.sub}>
                Đời {item.generation}
                {!item.is_alive && item.death_date_lunar
                  ? ` · Giỗ ${item.death_date_lunar} ÂL`
                  : ''}
              </Text>
            </View>
            <Text style={styles.status}>{item.is_alive ? 'Còn sống' : 'Đã mất'}</Text>
          </Pressable>
        )}
      />

      <MemberModal
        visible={Boolean(selected)}
        member={selected}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF7F2', padding: 14 },
  search: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  name: { fontSize: 15, fontWeight: '700', color: '#1C1917' },
  sub: { fontSize: 12, color: '#78716C', marginTop: 2 },
  status: { fontSize: 12, fontWeight: '600', color: '#9E2A2B' },
});
