import { router } from 'expo-router';

export type OrbitOption = 'home' | 'alarm' | 'note' | 'monitor' | 'settings';

/**
 * One destination table for the spiral menu. The menu is the only navigation
 * surface now, so every entry point (home and the secondary-screen dock) uses
 * the same routes.
 */
export function goToOrbit(option: OrbitOption): void {
  switch (option) {
    case 'home':
      router.navigate('/');
      break;
    case 'alarm':
      router.push('/alarms');
      break;
    case 'note':
      router.push('/note/new');
      break;
    case 'monitor':
      router.navigate('/monitor');
      break;
    case 'settings':
      router.navigate('/settings');
      break;
  }
}
