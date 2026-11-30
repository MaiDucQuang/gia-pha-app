import type {
  Marriage,
  Member,
  ParentChild,
  TreeOrientation,
} from '../types/genealogy';

export const TREE_CONSTANTS = {
  CARD_WIDTH: 210,
  CARD_HEIGHT: 112,
  SPOUSE_GAP: 24,
  SIBLING_GAP: 40,
  GENERATION_GAP: 88,
} as const;

export interface SpouseEntry {
  member: Member;
  marriage: Marriage;
  x: number;
  y: number;
}

export interface LayoutNode {
  id: string; // primary member id
  member: Member;
  spouses: SpouseEntry[];
  /** Tọa độ góc trên-trái của thẻ thành viên chính */
  x: number;
  y: number;
  /** Tổng chiều rộng/cao của cụm (thành viên chính + vợ/chồng) */
  unitWidth: number;
  unitHeight: number;
  hasChildren: boolean;
  isCollapsed: boolean;
  hiddenDescendantsCount: number;
}

export interface LayoutEdge {
  id: string;
  sourceId: string;
  targetId: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  type: 'parent-child' | 'marriage';
  relationType?: 'biological' | 'adopted';
}

export interface TreeLayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  bounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    width: number;
    height: number;
  };
  rootId: string | null;
}

export interface LayoutOptions {
  rootMemberId?: string | null;
  collapsedIds?: Set<string>;
  orientation?: TreeOrientation;
  filterBranchId?: string | null;
}

interface InternalTreeNode {
  member: Member;
  spouses: Array<{ member: Member; marriage: Marriage }>;
  children: InternalTreeNode[];
  isCollapsed: boolean;
  hiddenDescendantsCount: number;
  unitWidth: number;
  unitHeight: number;
  subtreeSpan: number;
  x: number;
  y: number;
}

/**
 * Tìm Thủy tổ (root) mặc định: thành viên không có cha/mẹ trong gia phả và có đời nhỏ nhất.
 */
export function findDefaultRootMember(
  members: Member[],
  parentChild: ParentChild[]
): Member | null {
  const activeMembers = members.filter((m) => !m.deleted_at);
  if (activeMembers.length === 0) return null;

  const childIds = new Set(
    parentChild.filter((pc) => !pc.deleted_at).map((pc) => pc.child_id)
  );

  const roots = activeMembers.filter((m) => !childIds.has(m.id));
  const candidates = roots.length > 0 ? roots : activeMembers;

  return [...candidates].sort((a, b) => {
    if (a.generation !== b.generation) return a.generation - b.generation;
    return (a.birth_order ?? 99) - (b.birth_order ?? 99);
  })[0];
}

function countAllDescendants(
  memberId: string,
  childrenMap: Map<string, string[]>,
  visited: Set<string>
): number {
  const kids = childrenMap.get(memberId) ?? [];
  let total = 0;
  for (const kidId of kids) {
    if (visited.has(kidId)) continue;
    visited.add(kidId);
    total += 1 + countAllDescendants(kidId, childrenMap, visited);
  }
  return total;
}

/**
 * Tính toán tọa độ cây gia phả không chồng lấn cho cả Web (React Flow) và Mobile (RN SVG).
 */
export function computeFamilyTreeLayout(
  members: Member[],
  parentChild: ParentChild[],
  marriages: Marriage[],
  options: LayoutOptions = {}
): TreeLayoutResult {
  const activeMembers = members.filter((m) => !m.deleted_at);
  const activePC = parentChild.filter((pc) => !pc.deleted_at);
  const activeMarriages = marriages.filter((m) => !m.deleted_at);

  const memberMap = new Map<string, Member>(activeMembers.map((m) => [m.id, m]));

  const rootMember =
    (options.rootMemberId ? memberMap.get(options.rootMemberId) : null) ??
    findDefaultRootMember(activeMembers, activePC);

  if (!rootMember) {
    return {
      nodes: [],
      edges: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 },
      rootId: null,
    };
  }

  const orientation: TreeOrientation = options.orientation ?? 'vertical';
  const collapsedIds = options.collapsedIds ?? new Set<string>();

  // Map cha/mẹ -> danh sách con (loại bỏ trùng lặp khi cả cha và mẹ cùng trỏ tới 1 con)
  const childrenMap = new Map<string, string[]>();
  const relationTypeMap = new Map<string, 'biological' | 'adopted'>();

  for (const pc of activePC) {
    if (!memberMap.has(pc.parent_id) || !memberMap.has(pc.child_id)) continue;
    const list = childrenMap.get(pc.parent_id) ?? [];
    if (!list.includes(pc.child_id)) {
      list.push(pc.child_id);
      childrenMap.set(pc.parent_id, list);
    }
    relationTypeMap.set(`${pc.parent_id}->${pc.child_id}`, pc.relation_type);
  }

  // Map thành viên -> danh sách hôn nhân
  const marriageMap = new Map<string, Array<{ member: Member; marriage: Marriage }>>();
  for (const mar of activeMarriages) {
    const p1 = memberMap.get(mar.partner1_id);
    const p2 = memberMap.get(mar.partner2_id);
    if (!p1 || !p2) continue;

    const list1 = marriageMap.get(p1.id) ?? [];
    list1.push({ member: p2, marriage: mar });
    marriageMap.set(p1.id, list1);

    const list2 = marriageMap.get(p2.id) ?? [];
    list2.push({ member: p1, marriage: mar });
    marriageMap.set(p2.id, list2);
  }

  // Sắp xếp vợ/chồng theo marriage_order
  for (const list of marriageMap.values()) {
    list.sort((a, b) => a.marriage.marriage_order - b.marriage.marriage_order);
  }

  const visitedInTree = new Set<string>();

  function buildNode(memberId: string): InternalTreeNode | null {
    if (visitedInTree.has(memberId)) return null;
    const member = memberMap.get(memberId);
    if (!member) return null;

    visitedInTree.add(memberId);

    const spouses = (marriageMap.get(memberId) ?? []).filter(
      (s) => !visitedInTree.has(s.member.id)
    );
    for (const s of spouses) {
      visitedInTree.add(s.member.id);
    }

    // Gom tất cả con của member chính và các vợ/chồng
    const rawChildIds = new Set<string>(childrenMap.get(memberId) ?? []);
    for (const s of spouses) {
      for (const cid of childrenMap.get(s.member.id) ?? []) {
        rawChildIds.add(cid);
      }
    }

    const sortedChildIds = Array.from(rawChildIds)
      .filter((cid) => memberMap.has(cid))
      .sort((a, b) => {
        const ma = memberMap.get(a)!;
        const mb = memberMap.get(b)!;
        return (ma.birth_order ?? 99) - (mb.birth_order ?? 99);
      });

    const isCollapsed = collapsedIds.has(memberId) && sortedChildIds.length > 0;
    const hiddenDescendantsCount = isCollapsed
      ? countAllDescendants(memberId, childrenMap, new Set([memberId]))
      : 0;

    const childNodes: InternalTreeNode[] = [];
    if (!isCollapsed) {
      for (const cid of sortedChildIds) {
        if (options.filterBranchId) {
          const cm = memberMap.get(cid);
          if (cm && cm.branch_id && cm.branch_id !== options.filterBranchId) {
            continue;
          }
        }
        const childNode = buildNode(cid);
        if (childNode) childNodes.push(childNode);
      }
    }

    const { CARD_WIDTH, CARD_HEIGHT, SPOUSE_GAP, SIBLING_GAP } = TREE_CONSTANTS;
    const unitWidth =
      orientation === 'vertical'
        ? CARD_WIDTH * (1 + spouses.length) + SPOUSE_GAP * spouses.length
        : CARD_WIDTH;
    const unitHeight =
      orientation === 'vertical'
        ? CARD_HEIGHT
        : CARD_HEIGHT * (1 + spouses.length) + SPOUSE_GAP * spouses.length;

    const selfSpan = orientation === 'vertical' ? unitWidth : unitHeight;

    let childrenSpan = 0;
    if (childNodes.length > 0) {
      childrenSpan =
        childNodes.reduce((sum, c) => sum + c.subtreeSpan, 0) +
        SIBLING_GAP * (childNodes.length - 1);
    }

    return {
      member,
      spouses,
      children: childNodes,
      isCollapsed,
      hiddenDescendantsCount,
      unitWidth,
      unitHeight,
      subtreeSpan: Math.max(selfSpan, childrenSpan),
      x: 0,
      y: 0,
    };
  }

  const rootTreeNode = buildNode(rootMember.id);
  if (!rootTreeNode) {
    return {
      nodes: [],
      edges: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 },
      rootId: null,
    };
  }

  const layoutNodes: LayoutNode[] = [];
  const layoutEdges: LayoutEdge[] = [];

  const { CARD_WIDTH, CARD_HEIGHT, SPOUSE_GAP, SIBLING_GAP, GENERATION_GAP } = TREE_CONSTANTS;

  function assignPositions(node: InternalTreeNode, spanStart: number, depth: number): void {
    const selfSpan = orientation === 'vertical' ? node.unitWidth : node.unitHeight;

    if (orientation === 'vertical') {
      node.x = spanStart + (node.subtreeSpan - selfSpan) / 2;
      node.y = depth * (CARD_HEIGHT + GENERATION_GAP);
    } else {
      node.x = depth * (CARD_WIDTH + GENERATION_GAP);
      node.y = spanStart + (node.subtreeSpan - selfSpan) / 2;
    }

    const spouseEntries: SpouseEntry[] = node.spouses.map((s, idx) => ({
      member: s.member,
      marriage: s.marriage,
      x:
        orientation === 'vertical'
          ? node.x + (idx + 1) * (CARD_WIDTH + SPOUSE_GAP)
          : node.x,
      y:
        orientation === 'vertical'
          ? node.y
          : node.y + (idx + 1) * (CARD_HEIGHT + SPOUSE_GAP),
    }));

    // Edge hôn nhân
    for (const sp of spouseEntries) {
      layoutEdges.push({
        id: `mar-${node.member.id}-${sp.member.id}`,
        sourceId: node.member.id,
        targetId: sp.member.id,
        sourceX: orientation === 'vertical' ? node.x + CARD_WIDTH : node.x + CARD_WIDTH / 2,
        sourceY: orientation === 'vertical' ? node.y + CARD_HEIGHT / 2 : node.y + CARD_HEIGHT,
        targetX: orientation === 'vertical' ? sp.x : sp.x + CARD_WIDTH / 2,
        targetY: orientation === 'vertical' ? sp.y + CARD_HEIGHT / 2 : sp.y,
        type: 'marriage',
      });
    }

    const rawChildIds = childrenMap.get(node.member.id) ?? [];
    const spouseChildIds = node.spouses.flatMap((s) => childrenMap.get(s.member.id) ?? []);
    const hasChildren = rawChildIds.length > 0 || spouseChildIds.length > 0;

    layoutNodes.push({
      id: node.member.id,
      member: node.member,
      spouses: spouseEntries,
      x: node.x,
      y: node.y,
      unitWidth: node.unitWidth,
      unitHeight: node.unitHeight,
      hasChildren,
      isCollapsed: node.isCollapsed,
      hiddenDescendantsCount: node.hiddenDescendantsCount,
    });

    if (node.children.length > 0) {
      const totalChildrenSpan =
        node.children.reduce((sum, c) => sum + c.subtreeSpan, 0) +
        SIBLING_GAP * (node.children.length - 1);
      let childCursor = spanStart + (node.subtreeSpan - totalChildrenSpan) / 2;

      const parentAnchorX =
        orientation === 'vertical'
          ? node.x + (node.spouses.length > 0 ? CARD_WIDTH + SPOUSE_GAP / 2 : CARD_WIDTH / 2)
          : node.x + CARD_WIDTH;
      const parentAnchorY =
        orientation === 'vertical'
          ? node.y + CARD_HEIGHT
          : node.y + (node.spouses.length > 0 ? CARD_HEIGHT + SPOUSE_GAP / 2 : CARD_HEIGHT / 2);

      for (const child of node.children) {
        assignPositions(child, childCursor, depth + 1);
        childCursor += child.subtreeSpan + SIBLING_GAP;

        const childAnchorX =
          orientation === 'vertical' ? child.x + CARD_WIDTH / 2 : child.x;
        const childAnchorY =
          orientation === 'vertical' ? child.y : child.y + CARD_HEIGHT / 2;

        const relType =
          relationTypeMap.get(`${node.member.id}->${child.member.id}`) ?? 'biological';

        layoutEdges.push({
          id: `pc-${node.member.id}-${child.member.id}`,
          sourceId: node.member.id,
          targetId: child.member.id,
          sourceX: parentAnchorX,
          sourceY: parentAnchorY,
          targetX: childAnchorX,
          targetY: childAnchorY,
          type: 'parent-child',
          relationType: relType,
        });
      }
    }
  }

  assignPositions(rootTreeNode, 0, 0);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of layoutNodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.unitWidth);
    maxY = Math.max(maxY, n.y + n.unitHeight);
  }

  return {
    nodes: layoutNodes,
    edges: layoutEdges,
    bounds: {
      minX: Number.isFinite(minX) ? minX : 0,
      minY: Number.isFinite(minY) ? minY : 0,
      maxX: Number.isFinite(maxX) ? maxX : 0,
      maxY: Number.isFinite(maxY) ? maxY : 0,
      width: Number.isFinite(maxX - minX) ? maxX - minX : 0,
      height: Number.isFinite(maxY - minY) ? maxY - minY : 0,
    },
    rootId: rootTreeNode.member.id,
  };
}
