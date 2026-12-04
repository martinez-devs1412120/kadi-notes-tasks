import * as Crypto from 'expo-crypto';

export function uid(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }
}
