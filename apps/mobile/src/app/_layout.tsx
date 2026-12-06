import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Inter_900Black } from '@expo-google-fonts/inter/900Black';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ToastHost } from '@/components/ToastHost';
import { useHydrated } from '@/hooks/useHydrated';
import { useNotificationObserver } from '@/hooks/useNotificationObserver';
import { useReminderScheduler } from '@/hooks/useReminderScheduler';
import { useTheme } from '@/hooks/useTheme';
import { installNotificationHandler } from '@/lib/notifications';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* splash may already be hidden during fast refresh */
});

// Must be installed before the first notification arrives.
installNotificationHandler();

/**
 * Mounted only after the store is hydrated and the navigator exists, so a
 * notification that launched the app can act on real tasks and deep link
 * without racing startup.
 */
function NotificationBridge() {
  useNotificationObserver();
  return null;
}

function Shell() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
  });
  const hydrated = useHydrated();
  const t = useTheme();

  useReminderScheduler();

  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {
      /* splash may already be hidden */
    });
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.bg },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="task/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="note/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
      <NotificationBridge />
      <ToastHost />
    </>
  );
}

export default function RootLayout() {
  const navigationTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: '#DFDAD6',
      card: '#DFDAD6',
      text: '#171718',
      border: '#C6C0B5',
      primary: '#E0863B',
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <Shell />
    </ThemeProvider>
  );
}
