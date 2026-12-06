import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Panel, SectionLabel } from '@/components/ui/Panel';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { makeBackup, normalizeBackup } from '@/lib/backup';
import {
  getPermissionState,
  requestExactAlarmPermission,
  requestPermission,
  rescheduleFromStore,
  scheduleTestNotification,
  type PermissionState,
} from '@/lib/notifications';
import { todayStr } from '@/lib/datetime';
import { FONTS } from '@/lib/theme';
import { useStore } from '@/store/useStore';

export default function SettingsScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const notes = useStore((s) => s.notes);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const importData = useStore((s) => s.importData);

  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const refreshPermission = useCallback(async () => {
    try {
      setPermission(await getPermissionState());
    } catch {
      setPermission(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshPermission();
    }, [refreshPermission]),
  );

  const enableNotifications = async () => {
    setBusy('permission');
    try {
      const next = await requestPermission();
      setPermission(next);
      if (next.granted) {
        setSettings({ notifications: true });
        await rescheduleFromStore();
      } else {
        Alert.alert(
          'Notifications are off',
          'Allow notifications in your device settings to get task reminders.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open settings', onPress: () => void Linking.openSettings() },
          ],
        );
      }
    } finally {
      setBusy(null);
    }
  };

  const allowExactAlarms = async () => {
    setBusy('exact');
    try {
      const granted = await requestExactAlarmPermission();
      setPermission(await getPermissionState());
      if (granted) {
        await rescheduleFromStore();
      } else {
        Alert.alert(
          'Still not allowed',
          'Android may delay reminders by a few minutes. You can allow exact alarms later in device settings.',
        );
      }
    } finally {
      setBusy(null);
    }
  };

  const toggleReminders = async (value: boolean) => {
    if (!value) {
      setSettings({ notifications: false });
      return;
    }
    if (permission?.granted) {
      setSettings({ notifications: true });
      return;
    }
    await enableNotifications();
  };

  const sendTest = async () => {
    setBusy('test');
    try {
      const next = await requestPermission();
      setPermission(next);
      if (!next.granted) {
        Alert.alert('Notifications are off', 'Enable notifications first.');
        return;
      }
      await scheduleTestNotification(settings.sound);
      Alert.alert('Test scheduled', 'A reminder will appear in about 5 seconds.');
    } catch (error) {
      Alert.alert(
        'Could not schedule',
        error instanceof Error ? error.message : 'Something went wrong.',
      );
    } finally {
      setBusy(null);
    }
  };

  const exportBackup = async () => {
    setBusy('export');
    try {
      const file = new File(Paths.cache, `kadi-backup-${todayStr()}.json`);
      if (file.exists) file.delete();
      file.create({ overwrite: true });
      await file.write(JSON.stringify(makeBackup(tasks, notes, settings), null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Kadi backup',
          UTI: 'public.json',
        });
      } else {
        Alert.alert('Backup ready', file.uri);
      }
    } catch (error) {
      Alert.alert(
        'Export failed',
        error instanceof Error ? error.message : 'Could not create the backup file.',
      );
    } finally {
      setBusy(null);
    }
  };

  const importBackup = async () => {
    setBusy('import');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets.length) return;
      const raw = await new File(result.assets[0].uri).text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        Alert.alert('Not a backup', 'That file is not valid JSON.');
        return;
      }
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray((parsed as { tasks?: unknown }).tasks) ||
        !Array.isArray((parsed as { notes?: unknown }).notes)
      ) {
        Alert.alert('Not a Kadi backup', 'This file does not contain Kadi tasks and notes.');
        return;
      }
      const data = normalizeBackup(parsed);
      Alert.alert(
        'Restore backup?',
        `This replaces the data on this device with ${data.tasks.length} tasks and ${data.notes.length} notes.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: () => {
              importData(data.tasks, data.notes, data.settings);
              Alert.alert('Backup restored');
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'Import failed',
        error instanceof Error ? error.message : 'Could not read that file.',
      );
    } finally {
      setBusy(null);
    }
  };

  const permissionText = !permission
    ? 'Checking permission…'
    : permission.granted
      ? 'Reminders can appear while the app is closed.'
      : permission.canAskAgain
        ? 'Not enabled yet. Turn on alarms to get reminded on time.'
        : 'Blocked in device settings. In-app reminders still work.';

  const liveTasks = tasks.filter((task) => !task.deletedAt).length;
  const liveNotes = notes.filter((note) => !note.deletedAt).length;
  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <Screen>
      <BrandHeader />
      <View style={styles.pageHead}>
        <View>
          <AppText variant="micro" color={t.ink3} uppercase>
            Preferences / device
          </AppText>
          <AppText variant="title" style={{ fontFamily: FONTS.extra }}>
            Settings
          </AppText>
        </View>
        <View style={[styles.deviceTag, { borderColor: t.line }]}>
          <AppText variant="micro" color={t.ink2} uppercase>
            Local
          </AppText>
        </View>
      </View>

      <SectionLabel>Notifications</SectionLabel>
      <Panel>
        <View style={styles.row}>
          <View
            style={[
              styles.iconTile,
              {
                backgroundColor: permission?.granted ? t.accent : t.surface2,
                borderColor: permission?.granted ? t.ink : t.line,
              },
            ]}>
            <Icon
              name={permission?.granted ? 'bell' : 'bell-off'}
              size={17}
              color={permission?.granted ? t.onAccent : t.ink2}
            />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">
              {permission?.granted ? 'Reminders enabled' : 'Reminders'}
            </AppText>
            <AppText variant="tiny" color={t.ink3} style={{ marginTop: 2 }}>
              {permissionText}
            </AppText>
          </View>
        </View>

        <View style={styles.buttonRow}>
          <Button
            label={permission?.granted ? 'Send test' : 'Enable notifications'}
            variant="primary"
            compact
            disabled={busy !== null}
            onPress={() => void (permission?.granted ? sendTest() : enableNotifications())}
          />
          <Button
            label="Open settings"
            compact
            onPress={() => void Linking.openSettings()}
          />
        </View>

        {Platform.OS === 'android' && permission && !permission.exactAlarms ? (
          <View style={[styles.warnBox, { backgroundColor: t.warnTint, borderColor: t.warn }]}>
            <AppText variant="tiny" color={t.warn}>
              Exact alarms are not allowed, so reminders can arrive a few minutes late.
            </AppText>
            <Button
              label="Allow exact alarms"
              compact
              disabled={busy !== null}
              onPress={() => void allowExactAlarms()}
            />
          </View>
        ) : null}

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <SwitchRow
          label="Scheduled alarms"
          description="Notify before and at each task time"
          value={settings.notifications}
          onChange={(value) => void toggleReminders(value)}
        />
        <SwitchRow
          label="Alarm sound"
          description="Play the device sound with reminders"
          value={settings.sound}
          onChange={(value) => setSettings({ sound: value })}
        />
      </Panel>

      <SectionLabel>Data</SectionLabel>
      <Panel>
        <View style={styles.row}>
          <View style={[styles.iconTile, { backgroundColor: t.accent, borderColor: t.ink }]}>
            <Icon name="smartphone" size={17} color={t.onAccent} />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">This device only</AppText>
            <AppText variant="tiny" color={t.ink3} style={{ marginTop: 2 }}>
              No account or server. {liveTasks} tasks and {liveNotes} notes are stored locally.
            </AppText>
          </View>
        </View>
        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <View style={styles.buttonRow}>
          <Button
            label={busy === 'export' ? 'Preparing…' : 'Export backup'}
            compact
            disabled={busy !== null}
            icon={<Icon name="download" size={13} color={t.ink2} />}
            onPress={() => void exportBackup()}
          />
          <Button
            label={busy === 'import' ? 'Reading…' : 'Import backup'}
            compact
            disabled={busy !== null}
            icon={<Icon name="upload" size={13} color={t.ink2} />}
            onPress={() => void importBackup()}
          />
        </View>
        <AppText variant="tiny" color={t.ink3} style={{ marginTop: 10 }}>
          Backups are JSON and work with both the mobile app and the Kadi web app. Export
          regularly if you want a copy outside this phone.
        </AppText>
      </Panel>

      <SectionLabel>About</SectionLabel>
      <Panel>
        <InfoRow label="Version" value={version} />
        <InfoRow label="Built with" value="Expo + React Native" />
        <InfoRow label="Storage" value="This device only" />
        <InfoRow label="Web app" value="Still available at the original URL" last />
      </Panel>

      <AppText variant="tiny" color={t.ink3} style={styles.footer}>
        Kadi keeps your notes and tasks close. No ads, no tracking.
      </AppText>
    </Screen>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.infoRow, !last && { borderBottomWidth: 1, borderBottomColor: t.line }]}>
      <AppText variant="micro" color={t.ink3} uppercase>
        {label}
      </AppText>
      <AppText variant="small" color={t.ink2} style={{ maxWidth: '68%', textAlign: 'right' }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pageHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 2,
  },
  deviceTag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 3,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1 },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 0,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  divider: { height: 1, marginVertical: 12 },
  warnBox: { borderRadius: 0, borderWidth: 1, padding: 10, gap: 8, marginTop: 12 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  footer: { textAlign: 'center', marginTop: 22 },
});
