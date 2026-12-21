import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { DisplayNumber, Hatch, Rule } from '@/components/ui/Editorial';
import { Icon } from '@/components/ui/Icon';
import { Panel, SectionLabel } from '@/components/ui/Panel';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { ALARM_TONES } from '@/lib/alarm-sounds';
import { makeBackup, normalizeBackup } from '@/lib/backup';
import {
  customAlarmExists,
  importCustomAlarm,
  removeCustomAlarm,
} from '@/lib/custom-alarm';
import { todayStr } from '@/lib/datetime';
import { VIBRATION_IDS, VIBRATION_LABELS } from '@/lib/haptics';
import {
  buildNativeAlarmSpec,
  isNativeAlarmAvailable,
  openNativeFullScreenIntentSettings,
  previewNativeAlarm,
} from '@/lib/native-alarm';
import {
  getPermissionState,
  requestExactAlarmPermission,
  requestPermission,
  rescheduleFromStore,
  scheduleTestNotification,
  type PermissionState,
} from '@/lib/notifications';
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
        return;
      }
      Alert.alert(
        'Notifications off',
        next.canAskAgain
          ? 'Reminders stay off until you enable them.'
          : 'Allow them in device settings.',
        next.canAskAgain
          ? [{ text: 'OK' }]
          : [
              { text: 'Later', style: 'cancel' },
              { text: 'Settings', onPress: () => void Linking.openSettings() },
            ],
      );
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
        Alert.alert('Exact alarms off', 'Reminders may arrive late.');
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
        Alert.alert('Notifications off', 'Turn on reminders first.');
        return;
      }
      await scheduleTestNotification(settings.sound, settings.alarmSound, settings.vibration);
      Alert.alert('Test scheduled', 'Arrives in about 5 seconds.');
    } catch (error) {
      Alert.alert(
        'Could not schedule',
        error instanceof Error ? error.message : 'Try again.',
      );
    } finally {
      setBusy(null);
    }
  };

  const ringTest = async () => {
    if (Platform.OS === 'android' && isNativeAlarmAvailable()) {
      const current = useStore.getState().settings;
      const started = await previewNativeAlarm(
        buildNativeAlarmSpec({
          id: `kadi-preview-${Date.now()}`,
          stage: 'test',
          fireAt: Date.now(),
          title: 'Test alarm',
          body: 'Sound, vibration and the full-screen alarm are working.',
          settings: {
            sound: current.sound,
            alarmSound: current.alarmSound,
            vibration: current.vibration,
            customAlarmUri: current.customAlarmUri,
          },
        }),
      );
      if (started) return;
    }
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
      Alert.alert('Custom sound', `${saved.name} is set.`, [
        { text: 'OK', style: 'cancel' },
        { text: 'Test', onPress: ringTest },
      ]);
    } catch (error) {
      Alert.alert(
        'Could not use that sound',
        error instanceof Error ? error.message : 'Choose a different file.',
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
        error instanceof Error ? error.message : 'Could not create the backup.',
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
        Alert.alert('Not a Kadi backup', 'Missing tasks or notes.');
        return;
      }
      const data = normalizeBackup(parsed);
      Alert.alert(
        'Restore backup?',
        `Replaces this device with ${data.tasks.length} tasks and ${data.notes.length} notes.`,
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

  const liveTasks = tasks.filter((task) => !task.deletedAt).length;
  const liveNotes = notes.filter((note) => !note.deletedAt).length;
  const version = Constants.expoConfig?.version || '1.7.0';
  const versionHead = version.slice(0, -1);
  const versionTail = version.slice(-1);

  const remindersOn = !!permission?.granted && settings.notifications;
  const statusText = !permission
    ? '…'
    : remindersOn
      ? 'On'
      : permission.granted || permission.canAskAgain
        ? 'Off'
        : 'Blocked';
  const statusColors = remindersOn
    ? { bg: t.alert, border: t.alert, fg: t.alertInk }
    : permission && !permission.granted && !permission.canAskAgain
      ? { bg: t.dangerTint, border: t.danger, fg: t.danger }
      : { bg: 'transparent', border: t.lineStrong, fg: t.ink2 };

  return (
    <Screen>
      <BrandHeader />

      <View style={styles.masthead}>
        <View style={styles.metaRow}>
          <AppText variant="micro" color={t.ink2}>
            Settings / Kadi
          </AppText>
          <AppText variant="micro" color={t.ink2}>
            Local only
          </AppText>
        </View>

        <AppText variant="label" color={t.ink2} style={styles.eyebrow}>
          Current version
        </AppText>
        <DisplayNumber
          value={versionHead}
          tail={versionTail}
          size={66}
          style={styles.bigNumber}
        />

        <Rule style={{ marginTop: 8 }} />

        <View style={styles.statRow}>
          <View style={styles.statCol}>
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Tasks
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${liveTasks}.`} tail="0" size={21} />
            </View>
            <Rule style={styles.statRule} />
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Notes
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${liveNotes}.`} tail="0" size={21} />
            </View>
          </View>
          <Hatch height={84} lines={19} style={styles.statHatch} />
        </View>
      </View>

      <View style={[styles.localBlock, { backgroundColor: t.panel }]}>
        <View style={styles.localTop}>
          <View style={styles.localLabelRow}>
            <View style={[styles.localMark, { borderColor: t.panelInk }]}>
              <View style={[styles.localMarkInner, { backgroundColor: t.alert }]} />
            </View>
            <AppText variant="label" color={t.panelMuted}>
              Local only
            </AppText>
          </View>
          <Icon name="smartphone" size={17} color={t.panelInk} />
        </View>
        <AppText variant="subtitle" color={t.panelInk} style={{ marginTop: 14 }}>
          No account. No cloud.
        </AppText>
        <AppText variant="tiny" color={t.panelMuted} style={{ marginTop: 4 }}>
          Tasks, notes and settings stay on this device.
        </AppText>
        <Hatch height={34} lines={24} color={t.panelMuted} style={{ marginTop: 16 }} />
      </View>

      <SectionLabel>01 / Appearance</SectionLabel>
      <Panel>
        <AppText variant="bodyStrong">Theme</AppText>
        <View style={styles.segment}>
          <Segmented
            options={THEME_OPTIONS}
            value={settings.theme}
            onChange={(theme) => setSettings({ theme })}
          />
        </View>
      </Panel>

      <SectionLabel>02 / Alerts</SectionLabel>
      <Panel>
        <View style={styles.row}>
          <View
            style={[
              styles.iconTile,
              {
                backgroundColor: remindersOn ? t.alert : 'transparent',
                borderColor: remindersOn ? t.alert : t.lineStrong,
              },
            ]}>
            <Icon
              name={remindersOn ? 'bell' : 'bell-off'}
              size={18}
              color={remindersOn ? t.alertInk : t.ink2}
            />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">Notifications</AppText>
          </View>
          <View
            style={[
              styles.statusTag,
              { backgroundColor: statusColors.bg, borderColor: statusColors.border },
            ]}>
            <AppText variant="micro" color={statusColors.fg}>
              {statusText}
            </AppText>
          </View>
        </View>

        <View style={styles.buttonRow}>
          {permission?.granted ? (
            <>
              <Button
                label="Test alarm"
                variant="primary"
                compact
                icon={<Icon name="bell" size={14} color={t.btnFg} />}
                onPress={ringTest}
              />
              <Button
                label="Test notification"
                compact
                disabled={busy !== null}
                onPress={() => void sendTest()}
              />
            </>
          ) : (
            <>
              <Button
                label={
                  permission && !permission.canAskAgain ? 'Open settings' : 'Enable reminders'
                }
                variant="primary"
                compact
                disabled={busy !== null}
                onPress={() => {
                  if (permission && !permission.canAskAgain) {
                    void Linking.openSettings();
                  } else {
                    void enableNotifications();
                  }
                }}
              />
              <Button
                label="Test alarm"
                compact
                icon={<Icon name="bell" size={14} color={t.ink2} />}
                onPress={ringTest}
              />
            </>
          )}
        </View>

        {Platform.OS === 'android' && permission && !permission.exactAlarms ? (
          <View style={[styles.warnBox, { backgroundColor: t.warnTint, borderColor: t.warn }]}>
            <AppText variant="tiny" color={t.warn}>
              Exact alarms off — reminders may be late.
            </AppText>
            <Button
              label="Allow exact alarms"
              compact
              disabled={busy !== null}
              onPress={() => void allowExactAlarms()}
            />
          </View>
        ) : null}

        {Platform.OS === 'android' && permission && !permission.fullScreenIntent ? (
          <View style={[styles.warnBox, { backgroundColor: t.warnTint, borderColor: t.warn }]}>
            <AppText variant="tiny" color={t.warn}>
              Full-screen alarms off — Kadi may not cover the lock screen. The alarm still
              rings.
            </AppText>
            <Button
              label="Allow full-screen alarms"
              compact
              onPress={() => void openNativeFullScreenIntentSettings()}
            />
          </View>
        ) : null}

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <SwitchRow
          label="Reminders"
          value={settings.notifications}
          onChange={(value) => void toggleReminders(value)}
        />
        <SwitchRow
          label="Reminder sound"
          value={settings.sound}
          onChange={(sound) => setSettings({ sound })}
        />
      </Panel>

      <SectionLabel>03 / Sound &amp; vibration</SectionLabel>
      <Panel>
        <AppText variant="bodyStrong">Vibration</AppText>
        <View style={styles.segment}>
          <Segmented
            options={VIBRATION_IDS.map((id) => ({ id, label: VIBRATION_LABELS[id] }))}
            value={settings.vibration}
            onChange={(vibration) => setSettings({ vibration })}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <AppText variant="bodyStrong">Alarm tone</AppText>
        <View style={styles.segment}>
          <Segmented
            options={ALARM_TONES.map((item) => ({ id: item.id, label: item.label }))}
            value={settings.alarmSound}
            onChange={(alarmSound) => setSettings({ alarmSound })}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <AppText variant="bodyStrong">Custom sound</AppText>
        <AppText variant="tiny" color={t.ink2} numberOfLines={1} style={styles.soundName}>
          {settings.customAlarmName || 'Built-in tone'}
        </AppText>
        <View style={styles.buttonRow}>
          <Button
            label={settings.customAlarmUri ? 'Change file' : 'Choose file'}
            compact
            disabled={busy !== null}
            icon={<Icon name="music" size={14} color={t.ink2} />}
            onPress={() => void pickCustomSound()}
          />
          {settings.customAlarmUri ? (
            <Button
              label="Remove"
              compact
              disabled={busy !== null}
              onPress={clearCustomSound}
            />
          ) : null}
        </View>
        {settings.customAlarmUri ? (
          <AppText variant="micro" color={t.ink2} style={styles.soundNote}>
            Full-screen and Android lock-screen alarms
          </AppText>
        ) : null}
      </Panel>

      <SectionLabel>04 / Data</SectionLabel>
      <Panel>
        <View style={styles.row}>
          <View style={[styles.iconTile, { backgroundColor: t.panel, borderColor: t.panel }]}>
            <Icon name="hard-drive" size={18} color={t.panelInk} />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">On this device</AppText>
            <AppText variant="small" color={t.ink2} style={styles.countLine}>
              {liveTasks} tasks · {liveNotes} notes
            </AppText>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: t.line }]} />
        <View style={styles.buttonRow}>
          <Button
            label={busy === 'export' ? 'Preparing…' : 'Export backup'}
            compact
            disabled={busy !== null}
            icon={<Icon name="download" size={14} color={t.ink2} />}
            onPress={() => void exportBackup()}
          />
          <Button
            label={busy === 'import' ? 'Reading…' : 'Import backup'}
            compact
            disabled={busy !== null}
            icon={<Icon name="upload" size={14} color={t.ink2} />}
            onPress={() => void importBackup()}
          />
        </View>
        <AppText variant="micro" color={t.ink2} style={styles.dataNote}>
          JSON · works with the web app
        </AppText>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  masthead: { marginTop: 14, paddingHorizontal: 16 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: { marginTop: 26 },
  bigNumber: { marginTop: 2 },
  statRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginTop: 12,
  },
  statCol: { flex: 1, minWidth: 0 },
  statLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 28,
  },
  spacer: { flex: 1 },
  statRule: { marginVertical: 7 },
  statHatch: { marginBottom: 2 },
  localBlock: { marginTop: 18, padding: 18 },
  localTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  localLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  localMark: {
    width: 15,
    height: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localMarkInner: { width: 5, height: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1 },
  iconTile: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTag: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minWidth: 48,
    alignItems: 'center',
  },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  divider: { height: 1, marginVertical: 14 },
  warnBox: { borderWidth: 1, padding: 12, gap: 9, marginTop: 14 },
  segment: { marginTop: 10 },
  soundName: { marginTop: 3 },
  soundNote: { marginTop: 12 },
  countLine: { marginTop: 2 },
  dataNote: { marginTop: 12 },
});
