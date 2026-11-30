'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng } from 'html-to-image';
import {
  ArrowDownUp,
  ArrowLeftRight,
  Download,
  Filter,
  Search,
  UserPlus,
} from 'lucide-react';
import type { Member } from '@gia-pha/shared';
import { computeFamilyTreeLayout } from '@gia-pha/shared';
import { useGenealogy } from '@/lib/store';
import { MemberUnitNode } from './MemberUnitNode';

const nodeTypes = {
  memberUnit: MemberUnitNode,
} as unknown as NodeTypes;

interface FamilyTreeCanvasProps {
  onQuickAdd: (
    type: 'child_of' | 'spouse_of' | 'parent_of' | 'root',
    targetMember?: Member
  ) => void;
}

function InnerTreeCanvas({ onQuickAdd }: FamilyTreeCanvasProps) {
  const {
    members,
    parentChild,
    marriages,
    branches,
    orientation,
    setOrientation,
    collapsedIds,
    toggleCollapse,
    selectedMemberId,
    setSelectedMemberId,
  } = useGenealogy();

  const { setCenter, fitView } = useReactFlow();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const layout = useMemo(
    () =>
      computeFamilyTreeLayout(members, parentChild, marriages, {
        orientation,
        collapsedIds,
        filterBranchId: branchFilter || null,
      }),
    [members, parentChild, marriages, orientation, collapsedIds, branchFilter]
  );

  const nodes: Node[] = useMemo(
    () =>
      layout.nodes.map((ln) => ({
        id: ln.id,
        type: 'memberUnit',
        position: { x: ln.x, y: ln.y },
        data: {
          layoutNode: ln,
          orientation,
          isSelected:
            selectedMemberId === ln.id ||
            ln.spouses.some((s) => s.member.id === selectedMemberId),
          isHighlighted:
            highlightedId === ln.id ||
            ln.spouses.some((s) => s.member.id === highlightedId),
          onSelectMember: (id: string) => setSelectedMemberId(id),
          onToggleCollapse: (id: string) => toggleCollapse(id),
          onQuickAdd: (type: 'child_of' | 'spouse_of' | 'parent_of', target: Member) =>
            onQuickAdd(type, target),
        },
        draggable: false,
      })),
    [
      layout.nodes,
      orientation,
      selectedMemberId,
      highlightedId,
      setSelectedMemberId,
      toggleCollapse,
      onQuickAdd,
    ]
  );

  const edges: Edge[] = useMemo(
    () =>
      layout.edges
        .filter((e) => e.type === 'parent-child')
        .map((e) => ({
          id: e.id,
          source: e.sourceId,
          target: e.targetId,
          type: 'smoothstep',
          style: {
            stroke: e.relationType === 'adopted' ? '#d97706' : '#9e2a2b',
            strokeWidth: 2,
            strokeDasharray: e.relationType === 'adopted' ? '5 4' : undefined,
          },
        })),
    [layout.edges]
  );

  const handleSearch = useCallback(
    (q: string) => {
      setSearchQuery(q);
      const trimmed = q.trim().toLowerCase();
      if (!trimmed) {
        setHighlightedId(null);
        return;
      }

      const foundNode = layout.nodes.find(
        (n) =>
          n.member.full_name.toLowerCase().includes(trimmed) ||
          n.spouses.some((s) => s.member.full_name.toLowerCase().includes(trimmed))
      );

      if (foundNode) {
        setHighlightedId(foundNode.id);
        setCenter(
          foundNode.x + foundNode.unitWidth / 2,
          foundNode.y + foundNode.unitHeight / 2,
          { zoom: 1, duration: 500 }
        );
      }
    },
    [layout.nodes, setCenter]
  );

  const handleExportPng = useCallback(async () => {
    if (!wrapperRef.current) return;
    const viewport = wrapperRef.current.querySelector('.react-flow__viewport') as HTMLElement | null;
    const target = viewport ?? wrapperRef.current;
    const dataUrl = await toPng(target, {
      backgroundColor: '#FAF7F2',
      quality: 0.95,
    });
    const link = document.createElement('a');
    link.download = `cay-gia-pha-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = dataUrl;
    link.click();
  }, []);

  return (
    <div className="relative flex h-full w-full flex-col">
      {/* Thanh công cụ trên cây */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white/95 px-4 py-2.5 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          {/* Tìm kiếm thành viên */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Tìm tên trên cây..."
              className="h-9 w-52 rounded-lg border border-stone-200 bg-stone-50 pl-8 pr-3 text-sm text-stone-800 outline-none focus:border-vermilion-600 focus:bg-white"
            />
          </div>

          {/* Lọc theo Chi/Phái */}
          {branches.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 h-9">
              <Filter className="h-3.5 w-3.5 text-stone-500" />
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="bg-transparent text-sm text-stone-700 outline-none"
              >
                <option value="">Tất cả các Chi</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setOrientation(orientation === 'vertical' ? 'horizontal' : 'vertical')
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            {orientation === 'vertical' ? (
              <>
                <ArrowLeftRight className="h-4 w-4 text-vermilion-600" />
                Cây ngang
              </>
            ) : (
              <>
                <ArrowDownUp className="h-4 w-4 text-vermilion-600" />
                Cây dọc
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => fitView({ duration: 400 })}
            className="inline-flex h-9 items-center rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Vừa màn hình
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <Download className="h-4 w-4" />
            Xuất ảnh
          </button>

          {members.length === 0 && (
            <button
              type="button"
              onClick={() => onQuickAdd('root')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-vermilion-600 px-3 text-sm font-medium text-white hover:bg-vermilion-700"
            >
              <UserPlus className="h-4 w-4" />
              Thêm Thủy tổ
            </button>
          )}
        </div>
      </div>

      {/* Canvas Cây gia phả */}
      <div ref={wrapperRef} className="relative flex-1 bg-parchment">
        {members.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-vermilion-50 text-vermilion-600">
                <UserPlus className="h-7 w-7" />
              </div>
              <h2 className="text-xl font-bold text-stone-900">
                Chưa có thành viên nào trong gia phả
              </h2>
              <p className="mt-2 text-sm text-stone-500">
                Hãy bắt đầu bằng việc thêm <strong>Thủy tổ</strong> (hoặc người đứng đầu nhánh)
                để dựng cây gia phả của dòng họ bạn.
              </p>
              <button
                type="button"
                onClick={() => onQuickAdd('root')}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-vermilion-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-vermilion-700"
              >
                <UserPlus className="h-4 w-4" />
                Thêm Thủy tổ đầu tiên
              </button>
            </div>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={2}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#d6cfc2" gap={24} />
            <Controls />
            <MiniMap
              nodeColor="#9e2a2b"
              maskColor="rgba(250, 247, 242, 0.7)"
              className="!rounded-lg !border !border-stone-200"
            />
          </ReactFlow>
        )}
      </div>
    </div>
  );
}

export function FamilyTreeCanvas(props: FamilyTreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerTreeCanvas {...props} />
    </ReactFlowProvider>
  );
}
