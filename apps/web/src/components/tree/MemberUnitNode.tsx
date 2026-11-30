'use client';

import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  Crown,
  Heart,
  Plus,
  UserPlus,
} from 'lucide-react';
import type { LayoutNode, Member, TreeOrientation } from '@gia-pha/shared';
import { TREE_CONSTANTS } from '@gia-pha/shared';

export interface MemberUnitNodeData extends Record<string, unknown> {
  layoutNode: LayoutNode;
  orientation: TreeOrientation;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelectMember: (memberId: string) => void;
  onToggleCollapse: (memberId: string) => void;
  onQuickAdd: (type: 'child_of' | 'spouse_of' | 'parent_of', targetMember: Member) => void;
}

function getYearLabel(m: Member): string {
  const birth = m.birth_date_solar ? m.birth_date_solar.slice(0, 4) : '?';
  if (m.is_alive) return `${birth} – Nay`;
  const death = m.death_date_solar ? m.death_date_solar.slice(0, 4) : '?';
  return `${birth} – ${death}`;
}

function MemberCard({
  member,
  isPrimary,
  isSelected,
  isHighlighted,
  onSelect,
  onQuickAdd,
}: {
  member: Member;
  isPrimary: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelect: () => void;
  onQuickAdd?: (type: 'child_of' | 'spouse_of' | 'parent_of') => void;
}) {
  const genderBorder =
    member.gender === 'male'
      ? 'border-l-4 border-l-vermilion-600'
      : 'border-l-4 border-l-amber-500';

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      style={{ width: TREE_CONSTANTS.CARD_WIDTH, height: TREE_CONSTANTS.CARD_HEIGHT }}
      className={`group relative flex flex-col justify-between rounded-xl border bg-white p-2.5 shadow-sm transition-all cursor-pointer select-none ${genderBorder} ${
        isHighlighted
          ? 'ring-2 ring-amber-400 border-amber-500 shadow-md'
          : isSelected
            ? 'ring-2 ring-vermilion-600 border-vermilion-600 shadow-md'
            : 'border-stone-200 hover:border-vermilion-600/50 hover:shadow'
      }`}
    >
      {/* Header: Đời & Huy hiệu */}
      <div className="flex items-center justify-between gap-1 text-[11px]">
        <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 font-medium text-stone-700">
          Đời {member.generation}
          {!isPrimary && ' · Dâu/Rể'}
        </span>

        {member.is_eldest && isPrimary && (
          <span
            title="Con trưởng / Đích tôn"
            className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800"
          >
            <Crown className="h-3 w-3 text-amber-600" />
            Trưởng
          </span>
        )}
      </div>

      {/* Họ tên & Tên húy */}
      <div className="min-w-0">
        <div className="truncate text-sm font-bold text-stone-900">
          {member.full_name}
        </div>
        {member.alias && (
          <div className="truncate text-[11px] italic text-stone-500">
            Húy: {member.alias}
          </div>
        )}
      </div>

      {/* Năm sinh - mất & Ngày giỗ */}
      <div className="flex items-center justify-between gap-1 text-[11px] text-stone-500">
        <span>{getYearLabel(member)}</span>
        {!member.is_alive && member.death_date_lunar && (
          <span className="truncate font-medium text-vermilion-700">
            Giỗ {member.death_date_lunar} ÂL
          </span>
        )}
      </div>

      {/* Quick Actions on Hover */}
      {isPrimary && onQuickAdd && (
        <>
          <div className="absolute -top-3 right-2 hidden items-center gap-1 group-hover:flex z-10">
            <button
              type="button"
              title="Thêm Cha/Mẹ (đời trước)"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd('parent_of');
              }}
              className="flex h-6 items-center gap-0.5 rounded-full border border-stone-200 bg-white px-2 text-[10px] font-medium text-stone-700 shadow hover:bg-stone-100"
            >
              <Plus className="h-3 w-3" />
              Cha/Mẹ
            </button>
          </div>
          <div className="absolute -bottom-3 right-2 hidden items-center gap-1 group-hover:flex z-10">
            <button
              type="button"
              title="Thêm Vợ/Chồng"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd('spouse_of');
              }}
              className="flex h-6 items-center gap-0.5 rounded-full border border-stone-200 bg-white px-2 text-[10px] font-medium text-stone-700 shadow hover:bg-amber-50 hover:text-amber-700"
            >
              <UserPlus className="h-3 w-3" />
              Phối ngẫu
            </button>
            <button
              type="button"
              title="Thêm Con"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd('child_of');
              }}
              className="flex h-6 items-center gap-0.5 rounded-full bg-vermilion-600 px-2 text-[10px] font-medium text-white shadow hover:bg-vermilion-700"
            >
              <Plus className="h-3 w-3" />
              Con
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function MemberUnitNodeComponent({ data }: NodeProps) {
  const {
    layoutNode,
    orientation,
    isSelected,
    isHighlighted,
    onSelectMember,
    onToggleCollapse,
    onQuickAdd,
  } = data as unknown as MemberUnitNodeData;

  const { member, spouses, hasChildren, isCollapsed, hiddenDescendantsCount } = layoutNode;
  const isVertical = orientation === 'vertical';

  return (
    <div
      className={`relative flex ${isVertical ? 'flex-row items-center' : 'flex-col items-center'}`}
      style={{
        gap: TREE_CONSTANTS.SPOUSE_GAP,
        width: layoutNode.unitWidth,
        height: layoutNode.unitHeight,
      }}
    >
      <Handle
        type="target"
        position={isVertical ? Position.Top : Position.Left}
        className="!bg-vermilion-600 !w-2 !h-2 !border-white"
      />

      <MemberCard
        member={member}
        isPrimary
        isSelected={isSelected}
        isHighlighted={isHighlighted}
        onSelect={() => onSelectMember(member.id)}
        onQuickAdd={(type) => onQuickAdd(type, member)}
      />

      {spouses.map((sp) => (
        <React.Fragment key={sp.member.id}>
          <div
            className={`pointer-events-none absolute flex items-center justify-center rounded-full bg-rose-50 border border-rose-200 text-rose-500 ${
              isVertical ? 'top-1/2 -translate-y-1/2' : 'left-1/2 -translate-x-1/2'
            }`}
            style={{
              width: 20,
              height: 20,
              left: isVertical ? sp.x - layoutNode.x - TREE_CONSTANTS.SPOUSE_GAP / 2 - 10 : undefined,
              top: !isVertical ? sp.y - layoutNode.y - TREE_CONSTANTS.SPOUSE_GAP / 2 - 10 : undefined,
            }}
          >
            <Heart className="h-2.5 w-2.5 fill-rose-500" />
          </div>
          <MemberCard
            member={sp.member}
            isPrimary={false}
            isSelected={isSelected}
            isHighlighted={isHighlighted}
            onSelect={() => onSelectMember(sp.member.id)}
          />
        </React.Fragment>
      ))}

      {hasChildren && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse(member.id);
          }}
          title={isCollapsed ? 'Mở rộng nhánh con cháu' : 'Thu gọn nhánh'}
          className={`nodrag absolute z-20 flex items-center gap-1 rounded-full border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-700 shadow-sm hover:bg-stone-50 ${
            isVertical
              ? '-bottom-3.5 left-1/2 -translate-x-1/2'
              : '-right-3.5 top-1/2 -translate-y-1/2'
          }`}
        >
          {isCollapsed ? (
            <>
              <ChevronRight className="h-3 w-3 text-vermilion-600" />
              <span className="text-vermilion-700">+{hiddenDescendantsCount}</span>
            </>
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>
      )}

      <Handle
        type="source"
        position={isVertical ? Position.Bottom : Position.Right}
        className="!bg-vermilion-600 !w-2 !h-2 !border-white"
      />
    </div>
  );
}

export const MemberUnitNode = memo(MemberUnitNodeComponent);
