import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { router, useFocusEffect } from 'expo-router';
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
import { isCloudConfigured, signOut } from '@/lib/supabase';
import {
  pullRemote,
  pushDirty,
  refreshPushRegistration,
  unregisterDevice,
} from '@/lib/sync';
import { todayStr } from '@/lib/datetime';
import { FONTS, RADIUS } from '@/lib/theme';
import { useCloud } from '@/store/useCloud';
import { useStore } from '@/store/useStore';

function timeAgo(iso: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default function SettingsScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const notes = useStore((s) => s.notes);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const importData = useStore((s) => s.importData);

  const session = useCloud((s) => s.session);
  const status = useCloud((s) => s.status);
  const message = useCloud((s) => s.message);
  const lastSyncedAt = useCloud((s) => s.lastSyncedAt);
  const markSynced = useCloud((s) => s.markSynced);
  const setStatus = useCloud((s) => s.setStatus);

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
        void refreshPushRegistration();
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

  const syncNow = async () => {
    if (!session) return;
    setBusy('sync');
    try {
      await pullRemote(session.user.id);
      await pushDirty(session.user.id);
      markSynced();
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Could not sync right now.';
      setStatus('error', text);
      Alert.alert('Sync failed', text);
    } finally {
      setBusy(null);
    }
  };

  const confirmSignOut = () => {
    if (!session) return;
    Alert.alert('Sign out?', 'Your data stays on this device. Cloud sync will stop until you sign back in.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy('signout');
            try {
              await unregisterDevice(session.user.id);
            } catch {
              /* best effort */
            }
            try {
              await signOut();
            } catch (error) {
              Alert.alert(
                'Could not sign out',
                error instanceof Error ? error.message : 'Try again.',
              );
            } finally {
              setBusy(null);
            }
          })();
        },
      },
    ]);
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

  const cloudLabel =
    status === 'synced'
      ? lastSyncedAt
        ? `Synced ${timeAgo(lastSyncedAt)}`
        : 'Up to date'
      : status === 'syncing'
        ? 'Syncing…'
        : status === 'error'
          ? message || 'Sync error'
          : status === 'signed-out'
            ? 'Signed out'
            : 'Local only';

  const liveTasks = tasks.filter((task) => !task.deletedAt).length;
  const liveNotes = notes.filter((note) => !note.deletedAt).length;
  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <Screen>
      <BrandHeader />
      <AppText variant="title" style={{ fontFamily: FONTS.extra }}>
        Settings
      </AppText>

      <SectionLabel>Notifications</SectionLabel>
      <Panel>
        <View style={styles.row}>
          <View style={[styles.iconTile, { backgroundColor: permission?.granted ? t.accent : t.surface2 }]}>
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
          <View style={[styles.warnBox, { backgroundColor: t.warnTint }]}>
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

      <SectionLabel>Cloud sync</SectionLabel>
      <Panel>
        {!isCloudConfigured ? (
          <>
            <View style={styles.row}>
              <View style={[styles.iconTile, { backgroundColor: t.surface2 }]}>
                <Icon name="cloud-off" size={17} color={t.ink2} />
              </View>
              <View style={styles.rowText}>
                <AppText variant="bodyStrong">Local-only mode</AppText>
                <AppText variant="tiny" color={t.ink3} style={{ marginTop: 2 }}>
                  Everything is stored on this phone. Add Supabase keys and rebuild to sync
                  between devices.
                </AppText>
              </View>
            </View>
          </>
        ) : !session ? (
          <>
            <View style={styles.row}>
              <View style={[styles.iconTile, { backgroundColor: t.surface2 }]}>
                <Icon name="cloud" size={17} color={t.ink2} />
              </View>
              <View style={styles.rowText}>
                <AppText variant="bodyStrong">Sync across devices</AppText>
                <AppText variant="tiny" color={t.ink3} style={{ marginTop: 2 }}>
                  Sign in to keep tasks and notes in step and receive a push when another
                  device adds one.
                </AppText>
              </View>
            </View>
            <View style={styles.buttonRow}>
              <Button
                label="Sign in"
                variant="primary"
                compact
                onPress={() => router.push('/auth')}
              />
            </View>
          </>
        ) : (
          <>
            <View style={styles.row}>
              <View style={[styles.iconTile, { backgroundColor: t.accent }]}>
                <Icon name="cloud" size={17} color={t.onAccent} />
              </View>
              <View style={styles.rowText}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {session.user.email || 'Signed in'}
                </AppText>
                <AppText variant="tiny" color={t.ink3} style={{ marginTop: 2 }}>
                  {cloudLabel}
                </AppText>
              </View>
            </View>
            <View style={styles.buttonRow}>
              <Button
                label={busy === 'sync' ? 'Syncing…' : 'Sync now'}
                compact
                disabled={busy !== null}
                onPress={() => void syncNow()}
              />
              <Button
                label="Sign out"
                variant="danger"
                compact
                disabled={busy !== null}
                onPress={confirmSignOut}
              />
            </View>
            <View style={[styles.divider, { backgroundColor: t.line }]} />
            <SwitchRow
              label="Push new tasks to other devices"
              description="Send a notification when a task is created here"
              value={settings.pushSync}
              onChange={(value) => setSettings({ pushSync: value })}
            />
          </>
        )}
      </Panel>

      <SectionLabel>Data</SectionLabel>
      <Panel>
        <AppText variant="small" color={t.ink2}>
          {liveTasks} tasks and {liveNotes} notes are stored on this device.
        </AppText>
        <View style={[styles.divider, { backgroundColor: t.line, marginTop: 12 }]} />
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
          Backups are JSON and work with both the mobile app and the Kadi web app.
        </AppText>
      </Panel>

      <SectionLabel>About</SectionLabel>
      <Panel>
        <InfoRow label="Version" value={version} />
        <InfoRow label="Built with" value="Expo + React Native" />
        <InfoRow label="Storage" value={isCloudConfigured ? 'Local + cloud' : 'This device only'} />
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
      <AppText variant="small" color={t.ink3}>
        {label}
      </AppText>
      <AppText variant="small" color={t.ink2} style={{ maxWidth: '68%', textAlign: 'right' }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1 },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  divider: { height: 1, marginVertical: 12 },
  warnBox: { borderRadius: RADIUS.sm, padding: 10, gap: 8, marginTop: 12 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  footer: { textAlign: 'center', marginTop: 22 },
});
