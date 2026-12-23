import { router } from 'expo-router';

export type NavOption = 'alarm' | 'home' | 'note' | 'monitor' | 'settings';

/**
 * One destination table for the stack menu. Every entry point (Home's orange
 * add band and the secondary-screen dock) shares these routes.
 */
export function goToNav(option: NavOption): void {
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
