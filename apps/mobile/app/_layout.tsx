import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { MobileGenealogyProvider } from '../src/store/GenealogyContext';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <MobileGenealogyProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </MobileGenealogyProvider>
    </GestureHandlerRootView>
  );
}
