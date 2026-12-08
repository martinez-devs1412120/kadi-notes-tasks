import type { AlarmSoundId } from './types';

export interface AlarmTone {
  id: AlarmSoundId;
  label: string;
  description: string;
  /** Base filename bundled by the expo-notifications config plugin. */
  file: string;
  /** Local asset used by the in-app alarm screen. */
  source: number;
}

export const ALARM_TONES: AlarmTone[] = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'Firm double beep',
    file: 'alarm_classic.wav',
    source: require('../../assets/sounds/alarm_classic.wav'),
  },
  {
    id: 'chime',
    label: 'Chime',
    description: 'Warm three-note rise',
    file: 'alarm_chime.wav',
    source: require('../../assets/sounds/alarm_chime.wav'),
  },
  {
    id: 'pulse',
    label: 'Pulse',
    description: 'Low repeating throb',
    file: 'alarm_pulse.wav',
    source: require('../../assets/sounds/alarm_pulse.wav'),
  },
];

export const ALARM_SOUND_IDS = ALARM_TONES.map((tone) => tone.id);

export function alarmTone(id: AlarmSoundId | undefined): AlarmTone {
  return ALARM_TONES.find((tone) => tone.id === id) || ALARM_TONES[0];
}

export function alarmSoundFile(id: AlarmSoundId | undefined): string {
  return alarmTone(id).file;
}
