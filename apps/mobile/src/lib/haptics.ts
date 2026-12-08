import * as Haptics from 'expo-haptics';

import type { VibrationMode } from './types';

export const VIBRATION_LABELS: Record<VibrationMode, string> = {
  off: 'Off',
  light: 'Light',
  medium: 'Medium',
  strong: 'Strong',
};

export const VIBRATION_IDS: VibrationMode[] = ['off', 'light', 'medium', 'strong'];

export function impactStyle(mode: VibrationMode): Haptics.ImpactFeedbackStyle {
  if (mode === 'light') return Haptics.ImpactFeedbackStyle.Light;
  if (mode === 'strong') return Haptics.ImpactFeedbackStyle.Heavy;
  return Haptics.ImpactFeedbackStyle.Medium;
}

/** Interval between haptic pulses while the full-screen alarm is ringing. */
export function alarmVibrationInterval(mode: VibrationMode): number {
  if (mode === 'light') return 1600;
  if (mode === 'strong') return 600;
  return 1000;
}

/** Android notification-channel pattern. Off returns null. */
export function vibrationPattern(mode: VibrationMode): number[] | null {
  if (mode === 'off') return null;
  if (mode === 'light') return [0, 150, 900];
  if (mode === 'strong') return [0, 800, 120, 800, 120, 800];
  return [0, 400, 180, 400];
}

/**
 * Repeating pattern for the full-screen alarm. Strong is almost continuous
 * rather than a polite buzz; light keeps a long pause so it stays distinct.
 */
export function alarmVibrationPattern(mode: VibrationMode): number[] | null {
  if (mode === 'off') return null;
  if (mode === 'light') return [0, 180, 1000];
  if (mode === 'strong') return [0, 1100, 100, 1100, 100, 1100];
  return [0, 600, 200];
}

export function tapHaptic(mode: VibrationMode): void {
  if (mode === 'off') return;
  void Haptics.impactAsync(impactStyle(mode));
}
