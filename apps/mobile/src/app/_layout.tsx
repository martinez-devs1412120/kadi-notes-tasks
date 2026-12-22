import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black/400Regular';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Inter_900Black } from '@expo-google-fonts/inter/900Black';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';

import { AlarmHost } from '@/components/AlarmHost';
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
 * notification that launched the app can act on real tasks and highlight the
 * task without racing startup.
 */
function NotificationBridge() {
  useNotificationObserver();
  return null;
}

function Shell() {
  const [fontsLoaded, fontError] = useFonts({
    ArchivoBlack_400Regular,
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

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.bg).catch(() => {
      /* web and older devices may not support this */
    });
  }, [t.bg]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.bg },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="alarms"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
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
      <AlarmHost />
    </>
  );
}

export default function RootLayout() {
  const t = useTheme();
  const navigationTheme = useMemo(() => {
    const base = t.mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: t.bg,
        card: t.bg,
        text: t.ink,
        border: t.line,
        primary: t.alert,
        notification: t.alert,
      },
    };
  }, [t]);

  return (
    <ThemeProvider value={navigationTheme}>
      <Shell />
    </ThemeProvider>
  );
}
