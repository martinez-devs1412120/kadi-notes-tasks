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
import { Segmented } from '@/components/ui/Segmented';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { ALARM_TONES, alarmTone } from '@/lib/alarm-sounds';
import { makeBackup, normalizeBackup } from '@/lib/backup';
import {
  customAlarmExists,
  importCustomAlarm,
  removeCustomAlarm,
} from '@/lib/custom-alarm';
import { todayStr } from '@/lib/datetime';
import { VIBRATION_IDS, VIBRATION_LABELS } from '@/lib/haptics';
import {
  getPermissionState,
  requestExactAlarmPermission,
  requestPermission,
  rescheduleFromStore,
  scheduleTestNotification,
  type PermissionState,
} from '@/lib/notifications';
import { FONTS } from '@/lib/theme';
import type { ThemeMode } from '@/lib/types';
import { useAlarm } from '@/store/useAlarm';
import { useStore } from '@/store/useStore';

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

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
      // A restored backup can point at a file that no longer exists on this
      // device. Fall back to a built-in tone instead of ringing silently.
      const current = useStore.getState().settings;
      if (current.customAlarmUri && !customAlarmExists(current.customAlarmUri)) {
        setSettings({ customAlarmUri: null, customAlarmName: null });
      }
    }, [refreshPermission, setSettings]),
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
      await scheduleTestNotification(settings.sound, settings.alarmSound, settings.vibration);
      Alert.alert('Test scheduled', 'A notification will appear in about 5 seconds.');
    } catch (error) {
      Alert.alert(
        'Could not schedule',
        error instanceof Error ? error.message : 'Something went wrong.',
      );
    } finally {
      setBusy(null);
    }
  };

  const ringTest = () => {
    useAlarm.getState().ring({
      stage: 'test',
      title: 'Test alarm',
      body: 'Sound, vibration and the full-screen alarm are working.',
    });
  };

  const pickCustomSound = async () => {
    setBusy('sound');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets.length) return;
      const asset = result.assets[0];
      const saved = await importCustomAlarm(
        {
          uri: asset.uri,
          name: asset.name,
          size: asset.size,
          mimeType: asset.mimeType,
        },
        useStore.getState().settings.customAlarmUri,
      );
      setSettings({ customAlarmUri: saved.uri, customAlarmName: saved.name });
      Alert.alert(
        'Custom alarm sound',
        `${saved.name} will play on the full-screen alarm.`,
        [
          { text: 'OK', style: 'cancel' },
          { text: 'Test alarm', onPress: ringTest },
        ],
      );
    } catch (error) {
      Alert.alert(
        'Could not use that sound',
        error instanceof Error ? error.message : 'Choose a different audio file.',
      );
    } finally {
      setBusy(null);
    }
  };

  const clearCustomSound = () => {
    removeCustomAlarm(settings.customAlarmUri);
    setSettings({ customAlarmUri: null, customAlarmName: null });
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
  const version = Constants.expoConfig?.version || '1.2.0';
  const tone = alarmTone(settings.alarmSound);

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

      <SectionLabel>Appearance</SectionLabel>
      <Panel>
        <AppText variant="bodyStrong">Theme</AppText>
        <AppText variant="tiny" color={t.ink3} style={styles.caption}>
          System follows your phone. Light and dark apply immediately.
        </AppText>
        <View style={styles.segment}>
          <Segmented
            options={THEME_OPTIONS}
            value={settings.theme}
            onChange={(theme) => setSettings({ theme })}
          />
        </View>
        <View style={[styles.swatches, { borderColor: t.line }]}>
          <View style={[styles.swatch, { backgroundColor: t.bg }]} />
          <View style={[styles.swatch, { backgroundColor: t.surface }]} />
          <View style={[styles.swatch, { backgroundColor: t.accent }]} />
          <View style={[styles.swatch, { backgroundColor: t.pop }]} />
          <View style={[styles.swatch, { backgroundColor: t.ink }]} />
          <AppText variant="micro" color={t.ink3} uppercase style={{ marginLeft: 'auto' }}>
            Cassette deck
          </AppText>
        </View>
      </Panel>

      <SectionLabel>Alarms & reminders</SectionLabel>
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
            label={permission?.granted ? 'Send test notification' : 'Enable notifications'}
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
          label="Play sound"
          description="Ring and vibrate for due tasks and the full-screen alarm"
          value={settings.sound}
          onChange={(value) => setSettings({ sound: value })}
        />

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <AppText variant="bodyStrong">Vibration</AppText>
        <AppText variant="tiny" color={t.ink3} style={styles.caption}>
          Used for task check-offs, the Add button and the full-screen alarm.
        </AppText>
        <View style={styles.segment}>
          <Segmented
            options={VIBRATION_IDS.map((id) => ({ id, label: VIBRATION_LABELS[id] }))}
            value={settings.vibration}
            onChange={(vibration) => setSettings({ vibration })}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <AppText variant="bodyStrong">Alarm tone</AppText>
        <AppText variant="tiny" color={t.ink3} style={styles.caption}>
          {tone.description} · also used for OS notifications.
        </AppText>
        <View style={styles.segment}>
          <Segmented
            options={ALARM_TONES.map((item) => ({ id: item.id, label: item.label }))}
            value={settings.alarmSound}
            onChange={(alarmSound) => setSettings({ alarmSound })}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <AppText variant="bodyStrong">Custom alarm sound</AppText>
        <AppText variant="tiny" color={t.ink3} style={styles.caption}>
          {settings.customAlarmName
            ? `${settings.customAlarmName} plays on the full-screen alarm.`
            : 'Pick a song or recording from your phone. It plays on the full-screen alarm.'}
        </AppText>
        <View style={styles.buttonRow}>
          <Button
            label={settings.customAlarmUri ? 'Change sound' : 'Choose from phone'}
            compact
            disabled={busy !== null}
            icon={<Icon name="music" size={13} color={t.ink2} />}
            onPress={() => void pickCustomSound()}
          />
          {settings.customAlarmUri ? (
            <Button
              label="Use built-in"
              compact
              disabled={busy !== null}
              onPress={clearCustomSound}
            />
          ) : null}
        </View>
        <AppText variant="tiny" color={t.ink3} style={{ marginTop: 8 }}>
          Custom audio is used whenever Kadi is open. Background notifications still use the
          built-in tone above.
        </AppText>

        <View style={styles.buttonRow}>
          <Button
            label="Test alarm"
            variant="primary"
            compact
            icon={<Icon name="bell" size={13} color={t.btnFg} />}
            onPress={ringTest}
          />
          <Button
            label={busy === 'test' ? 'Scheduling…' : 'Test notification'}
            compact
            disabled={busy !== null}
            onPress={() => void sendTest()}
          />
        </View>
        <AppText variant="tiny" color={t.ink3} style={{ marginTop: 8 }}>
          Test alarm rings in the app right now. Test notification arrives in about 5 seconds,
          even if Kadi is in the background.
        </AppText>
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
  caption: { marginTop: 2 },
  segment: { marginTop: 10 },
  swatches: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  swatch: { width: 18, height: 18, borderWidth: 1, borderColor: 'rgba(58, 50, 32, 0.25)' },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  footer: { textAlign: 'center', marginTop: 22 },
});
