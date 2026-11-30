import { describe, expect, it } from 'vitest';
import { computeFamilyTreeLayout, TREE_CONSTANTS } from '../src/tree/layoutEngine';
import { createSampleFamilyData } from '../src/seed/sampleFamily';

describe('computeFamilyTreeLayout', () => {
  it('dựng cây gia phả mẫu không có node nào bị chồng lấn (vertical)', () => {
    const { members, parentChild, marriages } = createSampleFamilyData();
    const layout = computeFamilyTreeLayout(members, parentChild, marriages, {
      orientation: 'vertical',
    });

    expect(layout.rootId).toBe('mem-1');
    expect(layout.nodes.length).toBeGreaterThan(0);

    // Kiểm tra không chồng lấn giữa các cụm node
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const overlapX = a.x < b.x + b.unitWidth && a.x + a.unitWidth > b.x;
        const overlapY = a.y < b.y + b.unitHeight && a.y + a.unitHeight > b.y;
        expect(overlapX && overlapY).toBe(false);
      }
    }
  });

  it('hỗ trợ thu gọn nhánh và đếm đúng số hậu duệ bị ẩn', () => {
    const { members, parentChild, marriages } = createSampleFamilyData();
    const layout = computeFamilyTreeLayout(members, parentChild, marriages, {
      collapsedIds: new Set(['mem-2']),
    });

    const mem2Node = layout.nodes.find((n) => n.id === 'mem-2');
    expect(mem2Node).toBeDefined();
    expect(mem2Node?.isCollapsed).toBe(true);
    // mem-2 có con: mem-5, mem-6 và cháu: mem-8, mem-9 => 4 hậu duệ
    expect(mem2Node?.hiddenDescendantsCount).toBe(4);
    expect(layout.nodes.find((n) => n.id === 'mem-5')).toBeUndefined();
  });

  it('dựng cây gia phả theo chiều ngang (horizontal) không chồng lấn', () => {
    const { members, parentChild, marriages } = createSampleFamilyData();
    const layout = computeFamilyTreeLayout(members, parentChild, marriages, {
      orientation: 'horizontal',
    });

    const root = layout.nodes.find((n) => n.id === 'mem-1');
    const child = layout.nodes.find((n) => n.id === 'mem-2');
    expect(root).toBeDefined();
    expect(child).toBeDefined();
    expect(child!.x).toBeGreaterThanOrEqual(root!.x + TREE_CONSTANTS.CARD_WIDTH);
  });
});
