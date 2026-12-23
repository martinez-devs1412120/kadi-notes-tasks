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
- An editorial sage design system with light and dark themes: muted sage canvas,
  near-black olive ink, oversized monospaced numerals with a faded trailing
  digit, full-bleed flat colour fields, square controls and hairline rules. Home
  is three equal bands: a square **K** brand bar with the live Archivo Black
  clock tucked top-right, a full-width orange **+** that slides in the stacked
  color-band menu for **Alarm**, **Home**, **Note**, **Monitor** and
  **Settings**, and the date anchored bottom-left on a dark panel. Alarm holds
  the inline form (no colour picker), a two-dial circular **When** picker and a
  searchable Incoming/Done alarm list from its top-right list icon. Note saves
  from a bottom bar, opens a searchable note list from its list icon and
  auto-numbers lists with Tab. Monitor reduces to a
  dark weekly/30-day fraction panel, the 18-week grid with its colour key and a
  top-right popup for the month calendar and day tasks. Settings shows the
  current version in a short full-width dark band.

There is no cloud sync or remote push. The app has no network code and needs no
environment variables or backend.

## Install the Android app

Download the latest APK from
[GitHub Releases](https://github.com/martinez-devs1412120/kadi-notes-tasks/releases/latest)
(`kadi-1.10.0-alarm.apk`). Install it over an older Kadi build to update in place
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
5. Create a task and pick its alarm date and time on the two circular dials in
   the **When** sheet.
6. Leave **Alarm at task time** on for the full-screen alarm, or turn it off for
   a notification-only alarm.

The planner schedules a "due" alarm at the task time. Tasks created in the
simplified editor ring at their time; tasks restored from older backups keep any
earlier "coming up" lead time already stored. Daily tasks are planned for the
next 7 days and refreshed whenever the app opens. The plan is capped at 48
pending notifications, under iOS's 64-notification limit.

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
  (tabs)/                Home · Notes · Monitor · Settings (stack, no tab bar)
  alarms.tsx             combined alarm form + search + alarm list
  task/[id].tsx          edit an existing task (time sheet, fields, color swatches)
  note/[id].tsx          create / edit a note (smart Tab numbering, bottom save)
  (tabs)/notes.tsx       searchable note list
src/components/          design system, NavMenu/NavDock, AlarmComposer,
                         task row, WhenSheet dials, full-screen alarm, calendar
src/lib/                 pure logic: datetime, when helpers, tasks, palette,
                         note numbering, reminder plan, backup, notifications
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

The native app uses an editorial sage system built around a muted sage canvas
(`#BEC1AF`), near-black olive ink (`#1F221A`), signal orange (`#DC5A3A`) and warm
cream (`#F7E9DC`). Pages are full-bleed edge to edge: colour fields, rules and
list rows reach the screen edge, with a 16 px inset only for the copy and
controls inside them. Home, Monitor and Settings share a square **K** `BrandBar`
with no Settings shortcut. Home is three equal bands: the brand bar with the
live **Archivo Black** clock tucked top-right (last minute digit greyed), the
full-width orange **+** opening the stacked full-width color-band menu, and the
dark date band anchored bottom-left. Monitor keeps one dark summary panel (`x/y
this week`
over the 30-day missed/total fraction), the 18-week grid with its All
done/Partial/Missed key, and a calendar icon that opens the month calendar plus
that day's tasks in a popup. Settings keeps the version numeral in a short
full-width dark band. Notes, Monitor and Settings keep a small square **+** dock
that reopens the same menu.

Tasks, Alarms, notes and settings all use the same sharp-cornered primitives:
flat colour bands, hairline rules, square list/close buttons, square checkboxes
and toggles, and tracked uppercase labels. The alarm workspace opens as a form
with no colour picker (new alarms auto-pick a palette tone) and a top-right list
icon holding the alarm count; the searchable list splits into Incoming (default)
and Done tabs. The note editor moves Save to a full-width bottom bar and puts a
note-list icon (with live count) beside the title; its search sits directly
above the note rows. Tab on a numbered line finishes the marker and starts the
next number. Both light and dark themes follow the system by default and can be
forced in Settings. The task editor keeps color swatches and the custom **When**
sheet: quick date chips and a horizontal date ribbon plus two circular rotatable
dials facing away from each other (hour on the left, minute on the right) and an
AM/PM pair.
