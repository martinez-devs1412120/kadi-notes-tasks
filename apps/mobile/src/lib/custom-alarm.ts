import { File, Paths } from 'expo-file-system';

/**
 * Custom alarm sounds are copied out of the picker cache into Kadi's document
 * folder. The picker URI can be temporary; a file:// URI in document storage
 * survives app restarts and cache cleanup.
 */
const MAX_CUSTOM_ALARM_BYTES = 25 * 1024 * 1024;

const AUDIO_EXTENSIONS = [
  '.mp3',
  '.m4a',
  '.mp4',
  '.aac',
  '.wav',
  '.ogg',
  '.oga',
  '.opus',
  '.flac',
  '.3gp',
  '.amr',
];

const MIME_EXTENSIONS: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/aac': '.aac',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/wave': '.wav',
  'audio/ogg': '.ogg',
  'audio/opus': '.opus',
  'audio/flac': '.flac',
  'audio/3gpp': '.3gp',
  'audio/amr': '.amr',
};

function extensionFor(name: string, mimeType?: string): string {
  const match = /\.[a-z0-9]{1,5}$/i.exec(name.trim());
  if (match) return match[0].toLowerCase();
  return MIME_EXTENSIONS[(mimeType || '').toLowerCase()] || '.mp3';
}

export function customAlarmExists(uri?: string | null): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export interface PickedAudio {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}

export async function importCustomAlarm(
  asset: PickedAudio,
  oldUri?: string | null,
): Promise<{ uri: string; name: string }> {
  if (asset.size !== undefined && asset.size <= 0) {
    throw new Error('That file is empty.');
  }
  if (asset.size !== undefined && asset.size > MAX_CUSTOM_ALARM_BYTES) {
    throw new Error('Choose an audio file smaller than 25 MB.');
  }

  const extension = extensionFor(asset.name, asset.mimeType);
  if (!AUDIO_EXTENSIONS.includes(extension)) {
    throw new Error('Use an MP3, M4A, WAV, OGG, FLAC or AAC audio file.');
  }

  const target = new File(Paths.document, `kadi-alarm-${Date.now()}${extension}`);
  await new File(asset.uri).copy(target);
  if (!target.exists) throw new Error('The audio file could not be copied.');

  if (oldUri && oldUri !== target.uri) {
    try {
      const old = new File(oldUri);
      if (old.exists) old.delete();
    } catch {
      /* an orphaned old tone is harmless */
    }
  }

  return { uri: target.uri, name: asset.name.trim().slice(0, 160) || 'Custom alarm' };
}

export function removeCustomAlarm(uri?: string | null): void {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    /* the file may already be gone */
  }
}
