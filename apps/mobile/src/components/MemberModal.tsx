import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Gender, Member, MemberInput } from '@gia-pha/shared';
import { useMobileGenealogy } from '../store/GenealogyContext';

interface MemberModalProps {
  visible: boolean;
  member: Member | null;
  onClose: () => void;
}

export function MemberModal({ visible, member, onClose }: MemberModalProps) {
  const { addMember, updateMember } = useMobileGenealogy();
  const [subMode, setSubMode] = useState<'edit' | 'add_child' | 'add_spouse'>('edit');
  const [fullName, setFullName] = useState('');
  const [alias, setAlias] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [isAlive, setIsAlive] = useState(true);
  const [deathLunar, setDeathLunar] = useState('');
  const [burialPlace, setBurialPlace] = useState('');

  useEffect(() => {
    setSubMode('edit');
    if (member) {
      setFullName(member.full_name);
      setAlias(member.alias ?? '');
      setGender(member.gender);
      setIsAlive(member.is_alive);
      setDeathLunar(member.death_date_lunar ?? '');
      setBurialPlace(member.burial_place ?? '');
    }
  }, [member, visible]);

  if (!member) return null;

  const switchToCreate = (mode: 'add_child' | 'add_spouse') => {
    setSubMode(mode);
    setFullName('');
    setAlias('');
    setGender(mode === 'add_spouse' ? (member.gender === 'male' ? 'female' : 'male') : 'male');
    setIsAlive(true);
    setDeathLunar('');
    setBurialPlace('');
  };

  const handleSave = async () => {
    if (!fullName.trim()) return;
    const payload: MemberInput = {
      full_name: fullName.trim(),
      alias: alias.trim() || null,
      gender,
      is_alive: isAlive,
      generation: subMode === 'add_child' ? member.generation + 1 : member.generation,
      is_eldest: false,
      is_death_lunar_leap: false,
      death_date_lunar: isAlive ? null : deathLunar.trim() || null,
      burial_place: isAlive ? null : burialPlace.trim() || null,
    };

    if (subMode === 'edit') {
      await updateMember(member.id, payload);
    } else if (subMode === 'add_child') {
      await addMember(payload, { type: 'child_of', targetMemberId: member.id });
    } else {
      await addMember(payload, { type: 'spouse_of', targetMemberId: member.id });
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {subMode === 'edit'
                ? `Đời ${member.generation} · ${member.full_name}`
                : subMode === 'add_child'
                  ? `Thêm Con của ${member.full_name}`
                  : `Thêm Vợ/Chồng của ${member.full_name}`}
            </Text>
            <Pressable onPress={onClose}>
              <Text style={styles.closeText}>Đóng</Text>
            </Pressable>
          </View>

          {subMode === 'edit' && (
            <View style={styles.quickRow}>
              <Pressable style={styles.quickBtn} onPress={() => switchToCreate('add_child')}>
                <Text style={styles.quickBtnText}>+ Thêm Con</Text>
              </Pressable>
              <Pressable style={styles.quickBtn} onPress={() => switchToCreate('add_spouse')}>
                <Text style={styles.quickBtnText}>+ Thêm Vợ/Chồng</Text>
              </Pressable>
            </View>
          )}

          <ScrollView style={styles.form}>
            <Text style={styles.label}>Họ và tên</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nguyễn Văn..."
            />

            <Text style={styles.label}>Tên húy / Tự</Text>
            <TextInput
              style={styles.input}
              value={alias}
              onChangeText={setAlias}
              placeholder="Cụ Phúc..."
            />

            <View style={styles.switchRow}>
              <Text style={styles.label}>Hiện còn sống</Text>
              <Switch value={isAlive} onValueChange={setIsAlive} />
            </View>

            {!isAlive && (
              <>
                <Text style={styles.label}>Ngày giỗ Âm lịch (DD/MM)</Text>
                <TextInput
                  style={styles.input}
                  value={deathLunar}
                  onChangeText={setDeathLunar}
                  placeholder="VD: 25/10"
                />

                <Text style={styles.label}>Mộ phần</Text>
                <TextInput
                  style={styles.input}
                  value={burialPlace}
                  onChangeText={setBurialPlace}
                  placeholder="Nghĩa trang..."
                />
              </>
            )}
          </ScrollView>

          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Lưu thông tin</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1917',
    flex: 1,
  },
  closeText: {
    color: '#78716C',
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: '#FDF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  quickBtnText: {
    color: '#9E2A2B',
    fontWeight: '600',
    fontSize: 13,
  },
  form: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#44403C',
    marginBottom: 4,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D6D3D1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtn: {
    backgroundColor: '#9E2A2B',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
