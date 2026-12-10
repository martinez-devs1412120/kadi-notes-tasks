const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const KADI_ALARM_PERMISSIONS = [
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.WAKE_LOCK',
  'android.permission.VIBRATE',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
];

/**
 * Kadi's native alarm launches MainActivity from a full-screen notification.
 * These window attributes let that activity appear over the keyguard and turn
 * the screen on; the native module handles the rest.
 */
const withKadiAlarm = (config) => {
  config = AndroidConfig.Permissions.withPermissions(config, KADI_ALARM_PERMISSIONS);

  return withAndroidManifest(config, (config) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    activity.$['android:showWhenLocked'] = 'true';
    activity.$['android:turnScreenOn'] = 'true';
    return config;
  });
};

module.exports = withKadiAlarm;
