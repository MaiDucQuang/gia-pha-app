import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import type { LayoutNode, Member } from '@gia-pha/shared';
import { computeFamilyTreeLayout, TREE_CONSTANTS } from '@gia-pha/shared';
import { useMobileGenealogy } from '../store/GenealogyContext';

interface MobileTreeCanvasProps {
  onSelectMember: (member: Member) => void;
}

function MemberCardBox({
  member,
  x,
  y,
  isPrimary,
  onPress,
}: {
  member: Member;
  x: number;
  y: number;
  isPrimary: boolean;
  onPress: () => void;
}) {
  const birthYear = member.birth_date_solar ? member.birth_date_solar.slice(0, 4) : '?';
  const deathYear = member.is_alive
    ? 'Nay'
    : member.death_date_solar
      ? member.death_date_solar.slice(0, 4)
      : '?';

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        {
          left: x,
          top: y,
          width: TREE_CONSTANTS.CARD_WIDTH,
          height: TREE_CONSTANTS.CARD_HEIGHT,
          borderLeftColor: member.gender === 'male' ? '#9E2A2B' : '#D97706',
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.genBadge}>
          Đời {member.generation}
          {!isPrimary ? ' · Dâu/Rể' : ''}
        </Text>
        {member.is_eldest && isPrimary && <Text style={styles.eldestBadge}>Trưởng</Text>}
      </View>

      <Text numberOfLines={1} style={styles.cardName}>
        {member.full_name}
      </Text>

      <View style={styles.cardFooter}>
        <Text style={styles.yearText}>
          {birthYear} - {deathYear}
        </Text>
        {!member.is_alive && member.death_date_lunar && (
          <Text style={styles.lunarText}>Giỗ {member.death_date_lunar} ÂL</Text>
        )}
      </View>
    </Pressable>
  );
}

export function MobileTreeCanvas({ onSelectMember }: MobileTreeCanvasProps) {
  const {
    members,
    parentChild,
    marriages,
    orientation,
    collapsedIds,
    toggleCollapse,
  } = useMobileGenealogy();

  const layout = useMemo(
    () =>
      computeFamilyTreeLayout(members, parentChild, marriages, {
        orientation,
        collapsedIds,
      }),
    [members, parentChild, marriages, orientation, collapsedIds]
  );

  const scale = useSharedValue(0.85);
  const savedScale = useSharedValue(0.85);
  const translateX = useSharedValue(24);
  const translateY = useSharedValue(24);
  const savedX = useSharedValue(24);
  const savedY = useSharedValue(24);

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = savedX.value + e.translationX;
      translateY.value = savedY.value + e.translationY;
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(2.2, Math.max(0.25, savedScale.value * e.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const composed = Gesture.Simultaneous(panGesture, pinchGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const canvasWidth = Math.max(800, layout.bounds.width + 200);
  const canvasHeight = Math.max(800, layout.bounds.height + 200);
  const offsetX = -layout.bounds.minX + 60;
  const offsetY = -layout.bounds.minY + 60;

  return (
    <View style={styles.container}>
      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.canvas, { width: canvasWidth, height: canvasHeight }, animatedStyle]}>
          <Svg width={canvasWidth} height={canvasHeight} style={StyleSheet.absoluteFill}>
            {layout.edges.map((e) => {
              const sx = e.sourceX + offsetX;
              const sy = e.sourceY + offsetY;
              const tx = e.targetX + offsetX;
              const ty = e.targetY + offsetY;

              if (e.type === 'marriage') {
                return (
                  <Path
                    key={e.id}
                    d={`M ${sx} ${sy} L ${tx} ${ty}`}
                    stroke="#FB7185"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                );
              }

              const midY = (sy + ty) / 2;
              const midX = (sx + tx) / 2;
              const d =
                orientation === 'vertical'
                  ? `M ${sx} ${sy} L ${sx} ${midY} L ${tx} ${midY} L ${tx} ${ty}`
                  : `M ${sx} ${sy} L ${midX} ${sy} L ${midX} ${ty} L ${tx} ${ty}`;

              return (
                <Path
                  key={e.id}
                  d={d}
                  fill="none"
                  stroke={e.relationType === 'adopted' ? '#D97706' : '#9E2A2B'}
                  strokeWidth={2}
                />
              );
            })}
          </Svg>

          {layout.nodes.map((ln: LayoutNode) => (
            <React.Fragment key={ln.id}>
              <MemberCardBox
                member={ln.member}
                x={ln.x + offsetX}
                y={ln.y + offsetY}
                isPrimary
                onPress={() => onSelectMember(ln.member)}
              />
              {ln.spouses.map((sp) => (
                <MemberCardBox
                  key={sp.member.id}
                  member={sp.member}
                  x={sp.x + offsetX}
                  y={sp.y + offsetY}
                  isPrimary={false}
                  onPress={() => onSelectMember(sp.member)}
                />
              ))}
              {ln.hasChildren && (
                <Pressable
                  onPress={() => toggleCollapse(ln.id)}
                  style={[
                    styles.collapseBtn,
                    {
                      left:
                        orientation === 'vertical'
                          ? ln.x + offsetX + TREE_CONSTANTS.CARD_WIDTH / 2 - 16
                          : ln.x + offsetX + TREE_CONSTANTS.CARD_WIDTH - 12,
                      top:
                        orientation === 'vertical'
                          ? ln.y + offsetY + TREE_CONSTANTS.CARD_HEIGHT - 12
                          : ln.y + offsetY + TREE_CONSTANTS.CARD_HEIGHT / 2 - 12,
                    },
                  ]}
                >
                  <Text style={styles.collapseText}>
                    {ln.isCollapsed ? `+${ln.hiddenDescendantsCount}` : '−'}
                  </Text>
                </Pressable>
              )}
            </React.Fragment>
          ))}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    overflow: 'hidden',
  },
  canvas: {
    position: 'relative',
  },
  card: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderLeftWidth: 4,
    padding: 10,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  genBadge: {
    fontSize: 11,
    color: '#57534E',
    backgroundColor: '#F5F5F4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  eldestBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  cardName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1C1917',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  yearText: {
    fontSize: 11,
    color: '#78716C',
  },
  lunarText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9E2A2B',
  },
  collapseBtn: {
    position: 'absolute',
    minWidth: 28,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6D3D1',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  collapseText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9E2A2B',
  },
});
