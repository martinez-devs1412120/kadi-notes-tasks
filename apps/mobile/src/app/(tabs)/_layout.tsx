import { Stack } from 'expo-router';

import { NavDock } from '@/components/NavDock';
import { useTheme } from '@/hooks/useTheme';

export default function TabsLayout() {
  const t = useTheme();
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: t.bg },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="notes" />
        <Stack.Screen name="monitor" />
        <Stack.Screen name="settings" />
      </Stack>
      <NavDock />
    </>
  );
}
