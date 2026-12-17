# Kadi for Android & iOS

The native Kadi app: notes, scheduled tasks, local alarms, streaks and backups.
Everything stays on the device — no account, server or cloud dependency.

Built with **Expo SDK 58**, **React Native 0.88**, **TypeScript** and
**Expo Router**. The original React + Vite PWA at the repository root is
separate and keeps deploying to GitHub Pages.

## Features

- Tasks, notes, daily repeats, completion history and the Monitor screen.
- **Per-task alarms** scheduled with the OS. At the due time a full-screen alarm
  loops sound and strong vibration until the task is marked done. On Android a
  native foreground service rings over the lock screen even when Kadi is closed
  or the phone is asleep, and the notification keeps **Mark done** and
  **Snooze 5m** actions.
- **Custom alarm sounds** picked from the phone and copied into app storage,
  with the bundled tones as a fallback.
- JSON backup export/import, compatible with the web app's backup files.
- The **Linen & Olive** design system with light and dark themes: linen paper,
  sage and butter accents, charcoal panels, oversized numerals and rounded,
  quiet cards. One-tap **New alarm** / **New note** actions and a centered Add
  menu make capture fast.

There is no cloud sync or remote push. The app has no network code and needs no
environment variables or backend.

## Install the Android app

Download the latest APK from
[GitHub Releases](https://github.com/martinez-devs1412120/kadi-notes-tasks/releases/latest)
(`kadi-1.5.0-alarm.apk`). Install it over an older Kadi build to update in place
and keep local data - same package and signing certificate. The release notes
include install steps, alarm behavior and a quick test checklist.

## Quick start

```bash
cd apps/mobile
npm install
npm start
```

Scan the QR code with **Expo Go**, or run a development build for the full native
stack:

```bash
npm run android   # connected Android device / emulator
npm run ios       # macOS + Xcode only
```

> iOS builds need macOS/Xcode locally, or a cloud build with EAS. This repo can
> be developed on Windows for Android and for Expo Go previews.

## Local reminders

1. Open **Settings → Notifications → Enable notifications**.
2. On Android 12+, allow **exact alarms** when prompted. Without it the OS may
   delay reminders by a few minutes; the app still schedules them.
3. On Android 14+, allow **full-screen alarms** so a due alarm can cover the lock
   screen. The alarm still rings if this is off - it just cannot take over the
   screen by itself.
4. Alarm vibration is registered with Android's alarm usage, so it keeps working
   while Kadi is closed and in Do Not Disturb. System vibration must be on for
   the phone to buzz.
5. Create a task with a date, time and reminder lead time.
6. Leave **Alarm at task time** on for the full-screen alarm, or turn it off for
   a notification-only reminder.

The planner schedules a "coming up" alarm before the task and a "due" alarm at
the task time. Daily tasks are planned for the next 7 days and refreshed
whenever the app opens. The plan is capped at 48 pending notifications, under
iOS's 64-notification limit.

## Backups and the web app

`Settings → Export backup` writes the same JSON shape as the web app:

```json
{ "app": "kadi", "version": 1, "tasks": [], "notes": [], "settings": {} }
```

You can restore a web backup in the app and vice versa. Web localStorage itself
is not shared with the native app — use export/import to move data.

Local data lives in the app's storage. Uninstalling the app or clearing its data
deletes it, so export a backup regularly if you want a copy outside the phone.

## Architecture

```
src/app/                 Expo Router routes
  _layout.tsx            fonts, theme, hydration, notification/scheduler hooks
  (tabs)/                Tasks · Notes · Monitor · Settings
  task/[id].tsx          create / edit a task
  note/[id].tsx          create / edit a note
src/components/          design system, task row, full-screen alarm, toasts, charts
src/lib/                 pure logic: datetime, tasks, palette, reminder plan,
                         backup validation, notification scheduling
src/store/               persisted Zustand store and toasts
tests/                   Vitest coverage for pure logic
```

Pure modules have no native imports, so they run under Vitest in Node. Native
integration lives in `src/lib/notifications.ts` and the hooks.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Expo dev server |
| `npm run android` | Open on Android |
| `npm run ios` | Open on iOS (macOS) |
| `npm test` | Vitest suite |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Expo ESLint config |
| `npm run doctor` | Expo dependency/config diagnostics |
| `npx expo export --platform android` | Verify a production JS bundle |
| `npm run build:android` | EAS preview APK |
| `npm run build:ios` | EAS production IPA |

## Limits and notes

- **Local alarms are the reminder engine.** They work without a network or
  account, but there is no cross-device sync or remote push.
- iOS allows at most 64 pending local notifications, so Kadi caps its plan at 48.
- Android OEM battery managers can still delay alarms; exact-alarm permission and
  the `alarmClock` delivery mode help.
- On Android, due alarms are played by a native foreground service on the alarm
  audio stream (custom sounds included), so they keep ringing when Kadi is closed
  or the phone is asleep. Android force-stop still cancels everything.
- Backups are manual. Export after big changes and keep the file somewhere safe.
- The app targets iOS and Android; the web PWA remains the web experience.

## Design

The native app uses the **Linen & Olive** system: warm linen paper, pale sage
`#CBD79E` and butter `#EFDF9F` accents, charcoal panels and rounded cards.
Labels stay sparse, dates and streak figures get oversized type, and a full-height
note editor keeps long notes scrolling smoothly. Both themes follow the system by
default and can be forced in Settings. Monitor keeps the HabitKit-style dot grid,
hatched bars and donut/line metrics.
