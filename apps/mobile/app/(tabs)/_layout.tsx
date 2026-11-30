import React from 'react';
import { Tabs } from 'expo-router';
import { CalendarHeart, GitFork, Users } from 'lucide-react-native';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#9E2A2B',
        tabBarInactiveTintColor: '#78716C',
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTitleStyle: { fontWeight: '700', color: '#1C1917' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Cây Gia Phả',
          tabBarIcon: ({ color, size }) => <GitFork color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="members"
        options={{
          title: 'Danh Bạ',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="anniversaries"
        options={{
          title: 'Ngày Giỗ',
          tabBarIcon: ({ color, size }) => <CalendarHeart color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
