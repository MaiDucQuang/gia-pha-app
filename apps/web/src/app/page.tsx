'use client';

import React, { useState } from 'react';
import type { Member } from '@gia-pha/shared';
import { useGenealogy } from '@/lib/store';
import { FamilyTreeCanvas } from '@/components/tree/FamilyTreeCanvas';
import { MemberDrawer } from '@/components/member/MemberDrawer';

export default function HomePage() {
  const { isLoading, selectedMemberId, setSelectedMemberId } = useGenealogy();
  const [createMode, setCreateMode] = useState<{
    relationType: 'child_of' | 'spouse_of' | 'parent_of' | 'root';
    targetMember?: Member;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-parchment text-stone-600">
        Đang tải cây gia phả...
      </div>
    );
  }

  const drawerMode = createMode
    ? {
        kind: 'create' as const,
        relationType: createMode.relationType,
        targetMember: createMode.targetMember,
      }
    : selectedMemberId
      ? { kind: 'view' as const, memberId: selectedMemberId }
      : null;

  return (
    <div className="relative h-full w-full">
      <FamilyTreeCanvas
        onQuickAdd={(relationType, targetMember) => {
          setSelectedMemberId(null);
          setCreateMode({ relationType, targetMember });
        }}
      />

      <MemberDrawer
        mode={drawerMode}
        onClose={() => {
          setCreateMode(null);
          setSelectedMemberId(null);
        }}
      />
    </div>
  );
}
