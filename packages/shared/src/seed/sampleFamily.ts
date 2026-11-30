import type {
  Branch,
  Family,
  Marriage,
  Member,
  ParentChild,
} from '../types/genealogy';

const NOW = '2026-01-01T00:00:00.000Z';

export interface SampleDataset {
  family: Family;
  branches: Branch[];
  members: Member[];
  parentChild: ParentChild[];
  marriages: Marriage[];
}

export function createSampleFamilyData(): SampleDataset {
  const familyId = 'fam-nguyen-001';
  const branch1Id = 'br-chi-giap';
  const branch2Id = 'br-chi-at';

  const family: Family = {
    id: familyId,
    name: 'Gia phả Họ Nguyễn (Chi Giáp)',
    origin: 'Làng Cổ Loa, Đông Anh, Hà Nội',
    description: 'Gia phả lưu truyền hậu duệ dòng họ Nguyễn, ghi chép từ Đời thứ nhất.',
    founder_id: 'mem-1',
    created_at: NOW,
    updated_at: NOW,
    deleted_at: null,
    sync_status: 'synced',
  };

  const branches: Branch[] = [
    {
      id: branch1Id,
      family_id: familyId,
      name: 'Chi Giáp (Chi Trưởng)',
      branch_order: 1,
      parent_branch_id: null,
      created_at: NOW,
      updated_at: NOW,
      deleted_at: null,
      sync_status: 'synced',
    },
    {
      id: branch2Id,
      family_id: familyId,
      name: 'Chi Ất (Chi Thứ)',
      branch_order: 2,
      parent_branch_id: null,
      created_at: NOW,
      updated_at: NOW,
      deleted_at: null,
      sync_status: 'synced',
    },
  ];

  const baseMember = (
    partial: Partial<Member> & Pick<Member, 'id' | 'full_name' | 'gender' | 'generation'>
  ): Member => ({
    family_id: familyId,
    branch_id: branch1Id,
    alias: null,
    avatar_url: null,
    is_alive: false,
    birth_order: null,
    is_eldest: false,
    birth_date_solar: null,
    birth_date_lunar: null,
    death_date_solar: null,
    death_date_lunar: null,
    is_death_lunar_leap: false,
    burial_place: null,
    hometown: 'Đông Anh, Hà Nội',
    occupation: null,
    biography: null,
    created_at: NOW,
    updated_at: NOW,
    deleted_at: null,
    sync_status: 'synced',
    ...partial,
  });

  const members: Member[] = [
    baseMember({
      id: 'mem-1',
      full_name: 'Nguyễn Văn Tổ',
      alias: 'Cụ Phúc Đường',
      gender: 'male',
      generation: 1,
      birth_order: 1,
      is_eldest: true,
      birth_date_solar: '1910-03-12',
      death_date_lunar: '25/10',
      burial_place: 'Nghĩa trang Gò Đống, Đông Anh',
      biography: 'Thủy tổ lập nghiệp tại vùng Cổ Loa, để lại đức lớn cho con cháu.',
    }),
    baseMember({
      id: 'mem-1-w',
      full_name: 'Trần Thị Tần',
      alias: 'Cụ Từ Thuận',
      gender: 'female',
      generation: 1,
      death_date_lunar: '12/05',
      burial_place: 'Nghĩa trang Gò Đống, Đông Anh',
    }),
    baseMember({
      id: 'mem-2',
      full_name: 'Nguyễn Văn Minh',
      alias: 'Ông Cả Minh',
      gender: 'male',
      generation: 2,
      birth_order: 1,
      is_eldest: true,
      branch_id: branch1Id,
      birth_date_solar: '1938-08-15',
      death_date_lunar: '03/02',
      burial_place: 'Nghĩa trang Gò Đống, Đông Anh',
    }),
    baseMember({
      id: 'mem-2-w',
      full_name: 'Lê Thị Hoa',
      gender: 'female',
      generation: 2,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '1942-11-20',
    }),
    baseMember({
      id: 'mem-3',
      full_name: 'Nguyễn Văn Hùng',
      gender: 'male',
      generation: 2,
      birth_order: 2,
      branch_id: branch2Id,
      birth_date_solar: '1945-04-02',
      death_date_lunar: '18/08',
    }),
    baseMember({
      id: 'mem-3-w',
      full_name: 'Phạm Thị Lan',
      gender: 'female',
      generation: 2,
      branch_id: branch2Id,
      is_alive: true,
      birth_date_solar: '1948-06-10',
    }),
    baseMember({
      id: 'mem-4',
      full_name: 'Nguyễn Thị Mai',
      gender: 'female',
      generation: 2,
      birth_order: 3,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '1950-01-19',
    }),
    baseMember({
      id: 'mem-5',
      full_name: 'Nguyễn Đức Anh',
      gender: 'male',
      generation: 3,
      birth_order: 1,
      is_eldest: true,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '1968-09-05',
      occupation: 'Kỹ sư xây dựng',
    }),
    baseMember({
      id: 'mem-5-w',
      full_name: 'Hoàng Thị Thảo',
      gender: 'female',
      generation: 3,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '1971-03-22',
    }),
    baseMember({
      id: 'mem-6',
      full_name: 'Nguyễn Đức Bình',
      gender: 'male',
      generation: 3,
      birth_order: 2,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '1973-12-14',
      occupation: 'Giáo viên',
    }),
    baseMember({
      id: 'mem-7',
      full_name: 'Nguyễn Quang Hải',
      gender: 'male',
      generation: 3,
      birth_order: 1,
      branch_id: branch2Id,
      is_alive: true,
      birth_date_solar: '1975-07-08',
    }),
    baseMember({
      id: 'mem-8',
      full_name: 'Nguyễn Gia Bảo',
      gender: 'male',
      generation: 4,
      birth_order: 1,
      is_eldest: true,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '1998-05-16',
      occupation: 'Lập trình viên',
    }),
    baseMember({
      id: 'mem-9',
      full_name: 'Nguyễn Minh Châu',
      gender: 'female',
      generation: 4,
      birth_order: 2,
      branch_id: branch1Id,
      is_alive: true,
      birth_date_solar: '2002-10-03',
    }),
  ];

  const pc = (id: string, parent_id: string, child_id: string): ParentChild => ({
    id,
    family_id: familyId,
    parent_id,
    child_id,
    relation_type: 'biological',
    created_at: NOW,
    updated_at: NOW,
    deleted_at: null,
    sync_status: 'synced',
  });

  const parentChild: ParentChild[] = [
    pc('pc-1', 'mem-1', 'mem-2'),
    pc('pc-2', 'mem-1', 'mem-3'),
    pc('pc-3', 'mem-1', 'mem-4'),
    pc('pc-4', 'mem-2', 'mem-5'),
    pc('pc-5', 'mem-2', 'mem-6'),
    pc('pc-6', 'mem-3', 'mem-7'),
    pc('pc-7', 'mem-5', 'mem-8'),
    pc('pc-8', 'mem-5', 'mem-9'),
  ];

  const mar = (id: string, partner1_id: string, partner2_id: string): Marriage => ({
    id,
    family_id: familyId,
    partner1_id,
    partner2_id,
    marriage_order: 1,
    status: 'married',
    marriage_date: null,
    created_at: NOW,
    updated_at: NOW,
    deleted_at: null,
    sync_status: 'synced',
  });

  const marriages: Marriage[] = [
    mar('mar-1', 'mem-1', 'mem-1-w'),
    mar('mar-2', 'mem-2', 'mem-2-w'),
    mar('mar-3', 'mem-3', 'mem-3-w'),
    mar('mar-4', 'mem-5', 'mem-5-w'),
  ];

  return { family, branches, members, parentChild, marriages };
}
