# Kadi for Android & iOS

The native Kadi app: notes, scheduled tasks, local alarms, streaks and an
optional Supabase cloud for syncing between devices.

Built with **Expo SDK 58**, **React Native 0.88**, **TypeScript** and
**Expo Router**. The original React + Vite PWA at the repository root is
untouched and keeps deploying to GitHub Pages.

## What works without any setup

- Tasks, notes, daily repeats, completion history and the Monitor screen.
- **Real local alarms** scheduled with the OS, so reminders fire while the app is
  closed (permission required). Each alarm has **Mark done** and **Snooze 5m**
  actions.
- JSON backup export/import, compatible with the web app's backup files.
- Dark mode and the cream/charcoal + lime design system.

Cloud sync and remote push light up only when you configure Supabase and EAS.
Without those keys the app stays in **local-only mode** and nothing leaves the
phone.

## Quick start

```bash
cd apps/mobile
npm install
npm start
```

Scan the QR code with **Expo Go** to try the UI and local notifications, or run a
development build for the full native stack.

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

Local notifications work in **Expo Go**, but **remote push requires a
development build** (Expo Go on Android no longer includes remote push since
SDK 53).

## Cloud sync + push

### 1. Create the database

Create a project at [supabase.com](https://supabase.com), then apply
[`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql):

```bash
cd apps/mobile
npx supabase init          # first time only; creates supabase/config.toml
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Or paste the SQL into the Supabase **SQL editor**. It creates `tasks`, `notes`
and `devices`, enables row-level security (each user only sees their own rows),
and publishes the tables for Realtime.

### 2. Configure auth

In Supabase → **Authentication → Providers**, keep **Email** enabled. Choose
whether new accounts need to confirm their email. The app supports sign in and
sign up with email + password.

### 3. Add the app keys

```bash
cp .env.example .env
```

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

The anon key is public by design; RLS protects the data. Never put the service
role key in the app. Cloud features stay disabled while these values are
missing, so the app still runs fully offline.

Restart the dev server after changing `.env`.

### 4. Deploy the push function

The edge function sends a short notification to the user's other devices when a
task is created, excluding the device that made the change.

```bash
npx supabase functions deploy notify-change
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically in the
Supabase function environment. No extra secrets are needed.

### 5. Create the EAS project and push credentials

```bash
npx eas-cli@latest login
npx eas-cli@latest init          # writes extra.eas.projectId into app.json
```

For Android remote push, EAS needs FCM credentials:

```bash
npx eas-cli@latest credentials
```

For iOS, EAS can manage the APNs key with an Apple Developer account. Then build:

```bash
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile production
```

If you prefer not to commit the project id, set `EXPO_PUBLIC_EAS_PROJECT_ID` in
`.env` instead.

### How sync behaves

- Local-first: every write lands in the Zustand store and an AsyncStorage outbox
  before it touches the network.
- Last-write-wins by `updatedAt`; deletions are soft (`deletedAt`) so they
  propagate instead of resurrecting.
- On sign-in the app pulls remote rows, merges, then uploads local rows.
- Supabase Realtime pushes other-device edits into the app immediately.
- On reconnect or foreground, the app pulls and flushes anything queued offline.
- Push is best-effort and never blocks a save.

## Architecture

```
src/app/                 Expo Router routes
  _layout.tsx            fonts, theme, hydration, notification/sync hooks
  (tabs)/                Today · Tasks · Notes · Monitor · Settings
  task/[id].tsx          create / edit a task
  note/[id].tsx          create / edit a note
  auth.tsx               optional email/password sign in
src/components/          design system + task row, toasts, heatmap, calendar
src/lib/                 pure logic: datetime, tasks, palette, reminder plan,
                         backup validation, Supabase row mapping, sync
src/store/               persisted Zustand store, cloud status, toasts
supabase/                migration and `notify-change` edge function
tests/                   Vitest coverage for pure logic
```

Pure modules have no native imports, so they run under Vitest in Node. Native
integration lives in `src/lib/notifications.ts`, `src/lib/sync.ts` and the
hooks.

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

## Backups and the web app

`Settings → Export backup` writes the same JSON shape as the web app:

```json
{ "app": "kadi", "version": 1, "tasks": [], "notes": [], "settings": {} }
```

You can restore a web backup in the app and vice versa. Web localStorage itself
is not shared with the native app — use export/import or cloud sync.

## Limits and notes

- **Remote push is most reliable on a physical device.** Android emulators need
  Google Play services, and iOS simulators need recent Xcode; physical devices
  are the path every push provider supports. Push also needs FCM/APNs
  credentials and a development or production build (not Expo Go on Android).
- Local reminders are the reliable path for scheduled tasks; push is only used
  to announce cross-device changes.
- iOS allows at most 64 pending local notifications, so Kadi caps its plan at 48.
- Android OEM battery managers can still delay alarms; exact-alarm permission and
  the `alarmClock` delivery mode help.
- Last-write-wins uses the device clock; large clock skew between devices can
  make an older edit win. Keep automatic time enabled.
- Signing in uploads the device's local data to that account by design (so an
  offline notebook can become a synced one). Sign out before handing the device
  to someone else and export/clear data if needed.
- The app targets iOS and Android; the web PWA remains the web experience.

## Design

The native app ports the web design system: cream `#f3efe7` / charcoal `#121212`,
lime `#d7f35a`, Inter, pastel full-card task colors, uppercase micro-labels,
tabular numerals, charcoal stat panels and the HabitKit-style dot grid.
