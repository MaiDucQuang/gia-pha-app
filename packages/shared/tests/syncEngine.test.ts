import { describe, expect, it } from 'vitest';
import { resolveLwwConflict, syncEntityTable } from '../src/sync/syncEngine';
import type { Member } from '../src/types/genealogy';

const makeMember = (id: string, updatedAt: string, name: string): Member => ({
  id,
  family_id: 'fam-1',
  branch_id: null,
  full_name: name,
  alias: null,
  gender: 'male',
  avatar_url: null,
  is_alive: true,
  generation: 1,
  birth_order: 1,
  is_eldest: true,
  birth_date_solar: null,
  birth_date_lunar: null,
  death_date_solar: null,
  death_date_lunar: null,
  is_death_lunar_leap: false,
  burial_place: null,
  hometown: null,
  occupation: null,
  biography: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: updatedAt,
  deleted_at: null,
  sync_status: 'pending',
});

describe('syncEngine', () => {
  it('giải quyết xung đột theo Last-Write-Wins', () => {
    const local = makeMember('m1', '2026-01-02T10:00:00.000Z', 'Tên cũ');
    const remote = makeMember('m1', '2026-01-02T11:00:00.000Z', 'Tên mới');
    const winner = resolveLwwConflict(local, remote);
    expect(winner.full_name).toBe('Tên mới');
  });

  it('đẩy bản ghi pending lên remote và kéo thay đổi mới về local', async () => {
    const pendingItem = makeMember('m1', '2026-01-02T10:00:00.000Z', 'Local');
    const remoteItem = makeMember('m2', '2026-01-02T12:00:00.000Z', 'Remote');

    let markedIds: string[] = [];
    let upserted: Member[] = [];

    const result = await syncEntityTable<Member>(
      'fam-1',
      {
        getPending: async () => [pendingItem],
        markSynced: async (ids) => {
          markedIds = ids;
        },
        upsertMany: async (items) => {
          upserted = items;
        },
      },
      {
        push: async () => {},
        pull: async () => [remoteItem],
      },
      '2026-01-01T00:00:00.000Z'
    );

    expect(result.pushedCount).toBe(1);
    expect(result.pulledCount).toBe(1);
    expect(markedIds).toEqual(['m1']);
    expect(upserted[0].id).toBe('m2');
    expect(upserted[0].sync_status).toBe('synced');
  });
});
