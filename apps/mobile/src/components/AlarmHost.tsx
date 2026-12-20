import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { useNow } from '@/hooks/useNow';
import { alarmTone } from '@/lib/alarm-sounds';
import { customAlarmExists } from '@/lib/custom-alarm';
import { fmtTime12, nowTime } from '@/lib/datetime';
import {
  alarmVibrationInterval,
  alarmVibrationPattern,
  impactStyle,
  VIBRATION_LABELS,
} from '@/lib/haptics';
import { stopNativeAlarm } from '@/lib/native-alarm';
import { dismissTaskNotifications } from '@/lib/notifications';
import { isInstanceDone } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import { useAlarm } from '@/store/useAlarm';
import { useStore } from '@/store/useStore';

import { DisplayNumber, Hatch } from './ui/Editorial';
import { Icon } from './ui/Icon';
import { AppText } from './ui/Text';

const STAGE_LABEL = {
  due: 'Due now',
  snooze: 'Snoozed alarm',
  test: 'Test alarm',
} as const;

/** Signal-orange wash and cream hairlines on the dark alarm surface. */
const ALARM_LINE = 'rgba(247, 233, 220, 0.18)';
const ALARM_TINT = 'rgba(220, 90, 58, 0.14)';

/**
 * Full-screen, looping alarm. The OS notification is the alarm when Kadi is
 * closed; while the app is open this takes over the screen. A real task alarm
 * can only be stopped with Done — Snooze and Back must not silence it.
 */
export function AlarmHost() {
  const t = useTheme();
  const alarm = useAlarm((s) => s.alarm);
  const dismiss = useAlarm((s) => s.dismiss);
  const sound = useStore((s) => s.settings.sound);
  const vibration = useStore((s) => s.settings.vibration);
  const alarmSound = useStore((s) => s.settings.alarmSound);
  const customAlarmUri = useStore((s) => s.settings.customAlarmUri);
  const customAlarmName = useStore((s) => s.settings.customAlarmName);
  const toggleTask = useStore((s) => s.toggleTask);
  const task = useStore((s) =>
    alarm?.taskId ? s.tasks.find((item) => item.id === alarm.taskId) : undefined,
  );
  const native = !!alarm?.native;

  const tone = alarmTone(alarmSound);
  const customSource = useMemo(
    () => (customAlarmExists(customAlarmUri) ? { uri: customAlarmUri as string } : null),
    [customAlarmUri],
  );
  // The Android foreground service owns audio and vibration, so the in-app
  // player stays silent to avoid doubling the alarm.
  const source = sound && !native ? customSource ?? tone.source : null;
  const player = useAudioPlayer(source);
  const status = useAudioPlayerStatus(player);
  const [pulse] = useState(() => new Animated.Value(1));
  const now = useNow(1000);
  const taskDone = !!(
    alarm?.taskId &&
    alarm.date &&
    task &&
    isInstanceDone(task, alarm.date)
  );
  const soundLabel = customSource ? customAlarmName || 'Custom sound' : tone.label;

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      shouldRouteThroughEarpiece: false,
      interruptionMode: 'doNotMixPersistent',
    }).catch(() => {
      /* audio mode is best-effort on older devices */
    });
  }, []);

  useEffect(() => {
    if (!alarm) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.09,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
      pulse.setValue(1);
    };
  }, [alarm, pulse]);

  // If the native loop ever stops at the end of a short clip, restart it. This
  // is what keeps a custom 5-second sound ringing until the task is done.
  useEffect(() => {
    if (!alarm || !sound || alarm.native) return;
    if (status.didJustFinish) {
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {
          /* the loop flag is usually enough */
        });
    }
  }, [alarm, player, sound, status.didJustFinish]);

  useEffect(() => {
    if (!alarm) return;
    let cancelled = false;

    if (sound && !native) {
      void (async () => {
        try {
          // expo-audio exposes these mutable controls on its player instance.
          // eslint-disable-next-line react-hooks/immutability
          player.loop = true;
          player.volume = 1;
          await player.seekTo(0);
          if (!cancelled) player.play();
        } catch {
          /* if the tone cannot play, vibration still runs */
        }
      })();
    }

    activateKeepAwakeAsync('kadi-alarm').catch(() => {
      /* keep-awake is a nicety */
    });

    let iosTimer: ReturnType<typeof setInterval> | null = null;
    if (vibration !== 'off' && !native) {
      if (Platform.OS === 'android') {
        // Android's repeating waveform is the strongest continuous vibration
        // available without a custom native module.
        const pattern = alarmVibrationPattern(vibration);
        if (pattern) Vibration.vibrate(pattern, true);
      } else {
        void Haptics.impactAsync(impactStyle(vibration)).catch(() => {
          /* haptics may be unavailable */
        });
        Vibration.vibrate();
        iosTimer = setInterval(() => {
          void Haptics.impactAsync(impactStyle(vibration)).catch(() => {
            /* haptics may be unavailable */
          });
          Vibration.vibrate();
        }, alarmVibrationInterval(vibration));
      }
    }

    return () => {
      cancelled = true;
      if (!native) {
        // Always silence the JS player so a native alarm that replaces this
        // one never doubles the tone. Vibration is only cancelled when no
        // native alarm has taken over; otherwise we would kill its waveform.
        player.pause();
        if (!useAlarm.getState().alarm?.native) Vibration.cancel();
        if (iosTimer) clearInterval(iosTimer);
      }
      deactivateKeepAwake('kadi-alarm').catch(() => {
        /* already released */
      });
    };
  }, [alarm, native, player, sound, vibration]);

  // If the task is completed from the notification action, stop the ringing.
  useEffect(() => {
    if (!alarm || alarm.stage === 'test' || !taskDone) return;
    if (alarm.native) void stopNativeAlarm();
    if (alarm.taskId && alarm.date) {
      void dismissTaskNotifications(alarm.taskId, alarm.date);
    }
    dismiss();
  }, [alarm, dismiss, taskDone]);

  if (!alarm) return null;

  const done = () => {
    // Always stop the service: it may own the ringing even if the first JS
    // sync missed the native-active event and fell back to the in-app alarm.
    void stopNativeAlarm();
    if (alarm.taskId && alarm.date) {
      const current = useStore.getState().tasks.find((item) => item.id === alarm.taskId);
      if (current && !isInstanceDone(current, alarm.date)) {
        toggleTask(alarm.taskId, alarm.date);
      }
      void dismissTaskNotifications(alarm.taskId, alarm.date);
    }
    dismiss();
  };

  const closeTest = () => {
    if (alarm.native) void stopNativeAlarm();
    dismiss();
  };

  const time = fmtTime12(nowTime(now));
  const [hhmm, meridiem] = time.split(' ');

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        // A real task alarm cannot be dismissed with the Android back button.
        if (alarm.stage === 'test') closeTest();
      }}>
      <StatusBar style="light" />
      <SafeAreaView
        style={[styles.safe, { backgroundColor: t.panel }]}
        edges={['top', 'bottom']}>
        <View style={styles.top}>
          <View style={styles.topLeft}>
            <View style={[styles.liveDot, { backgroundColor: t.alert }]} />
            <AppText variant="label" color={t.alert}>
              Kadi alarm
            </AppText>
          </View>
          <AppText variant="micro" color={t.panelMuted}>
            {STAGE_LABEL[alarm.stage]}
          </AppText>
        </View>

        <View style={styles.center}>
          <Animated.View
            style={[
              styles.bell,
              {
                borderColor: ALARM_LINE,
                backgroundColor: ALARM_TINT,
                transform: [{ scale: pulse }],
              },
            ]}>
            <Icon name="bell" size={40} color={t.alert} />
          </Animated.View>

          <View style={styles.clock}>
            <DisplayNumber
              value={hhmm.slice(0, -1)}
              tail={hhmm.slice(-1)}
              size={78}
              color={t.panelInk}
              fadedColor={t.panelMuted}
            />
            <AppText
              color={t.alert}
              style={{
                fontFamily: FONTS.monoBold,
                fontWeight: '700',
                fontSize: 16,
                marginBottom: 12,
              }}>
              {meridiem}
            </AppText>
          </View>

          <AppText
            variant="hero"
            color={t.panelInk}
            numberOfLines={3}
            style={styles.title}>
            {alarm.title}
          </AppText>
          {alarm.body ? (
            <AppText
              variant="small"
              color={t.panelMuted}
              numberOfLines={3}
              style={styles.body}>
              {alarm.body}
            </AppText>
          ) : null}

          <View style={[styles.meta, { borderColor: ALARM_LINE }]}>
            <View style={styles.metaItem}>
              <Icon name={sound ? 'volume-2' : 'volume-x'} size={13} color={t.panelMuted} />
              <AppText variant="micro" color={t.panelMuted}>
                {sound ? soundLabel : 'Silent'}
              </AppText>
            </View>
            <View style={[styles.metaDivider, { backgroundColor: ALARM_LINE }]} />
            <View style={styles.metaItem}>
              <Icon name="smartphone" size={13} color={t.panelMuted} />
              <AppText variant="micro" color={t.panelMuted}>
                {VIBRATION_LABELS[vibration]} vibration
              </AppText>
            </View>
          </View>
          <Hatch height={30} lines={26} color={ALARM_LINE} style={styles.hatch} />
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={alarm.stage === 'test' ? 'Stop test alarm' : 'Mark task done'}
            onPress={alarm.stage === 'test' ? closeTest : done}
            style={({ pressed }) => [
              styles.button,
              styles.doneButton,
              { backgroundColor: t.alert, opacity: pressed ? 0.82 : 1 },
            ]}>
            <Icon name="check" size={16} color={t.alertInk} />
            <AppText
              variant="bodyStrong"
              color={t.alertInk}
              style={{ textTransform: 'uppercase', letterSpacing: 1.2, fontSize: 13 }}>
              {alarm.stage === 'test' ? 'Stop' : 'Done'}
            </AppText>
          </Pressable>
        </View>
        <AppText variant="micro" color={t.panelMuted} style={styles.hint}>
          {alarm.stage === 'test'
            ? 'This is how your alarm will sound.'
            : 'This alarm keeps ringing until you mark the task done.'}
        </AppText>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 22 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 6,
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  liveDot: { width: 7, height: 7, borderRadius: 999 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  bell: {
    width: 104,
    height: 104,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  clock: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  title: {
    textAlign: 'center',
    fontSize: 26,
    lineHeight: 31,
    maxWidth: 340,
    marginTop: 6,
  },
  body: { textAlign: 'center', maxWidth: 320 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginTop: 18,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaDivider: { width: 1, height: 16, marginHorizontal: 12 },
  hatch: { marginTop: 18, alignSelf: 'stretch' },
  actions: { flexDirection: 'row', paddingBottom: 10 },
  button: {
    flex: 1,
    minHeight: 56,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 1,
  },
  doneButton: { borderColor: 'transparent' },
  hint: { textAlign: 'center', paddingBottom: 12 },
});
