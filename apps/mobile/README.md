# Kadi for Android & iOS

The native Kadi app: notes, scheduled tasks, local alarms, streaks and backups.
Everything stays on the device — no account, server or cloud dependency.

Built with **Expo SDK 58**, **React Native 0.88**, **TypeScript** and
**Expo Router**. The original React + Vite PWA at the repository root is
separate and keeps deploying to GitHub Pages.

## Features

- Tasks, notes, daily repeats, completion history and the Monitor screen.
- **Real local alarms** scheduled with the OS, so reminders fire while the app is
  closed (permission required). Each alarm has **Mark done** and **Snooze 5m**
  actions.
- JSON backup export/import, compatible with the web app's backup files.
- Dark mode and the cream/charcoal + lime design system.

There is no cloud sync or remote push. The app has no network code and needs no
environment variables or backend.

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
3. Create a task with a date, time and reminder lead time.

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
  (tabs)/                Today · Tasks · Notes · Monitor · Settings
  task/[id].tsx          create / edit a task
  note/[id].tsx          create / edit a note
src/components/          design system + task row, toasts, heatmap, calendar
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
- Backups are manual. Export after big changes and keep the file somewhere safe.
- The app targets iOS and Android; the web PWA remains the web experience.

## Design

The native app ports the web design system: cream `#f3efe7` / charcoal `#121212`,
lime `#d7f35a`, Inter, pastel full-card task colors, uppercase micro-labels,
tabular numerals, charcoal stat panels and the HabitKit-style dot grid.
