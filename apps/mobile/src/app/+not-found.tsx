import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';

export default function NotFoundScreen() {
  const t = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={[styles.wrap, { backgroundColor: t.bg }]}>
        <AppText variant="title">Nothing here.</AppText>
        <AppText variant="small" color={t.ink3}>
          That screen does not exist.
        </AppText>
        <Button label="Back to Today" variant="primary" onPress={() => router.replace('/')} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 30 },
});
