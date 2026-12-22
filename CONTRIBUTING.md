# Contributing to KADI

Thanks for contributing! KADI is a personal notes + tasks app with scheduled
alarms and daily habit-style tracking. The repository holds two apps:

- **Web PWA** at the repository root (React + Vite), deployed to GitHub Pages.
- **Native app** in [`apps/mobile`](./apps/mobile) (Expo SDK 58, React Native,
  Expo Router), shipped as an Android APK through EAS and GitHub Releases.

## Setup

### Web PWA

```bash
npm install     # once
npm run dev     # dev server -> http://localhost:5173
```

### Native app

```bash
cd apps/mobile
npm install     # once
npm start       # Expo dev server
```

## Workflow

1. Branch from `main`: `git checkout -b feat/my-change`
2. Make your change, keep commits small and written in the imperative mood
   (e.g. `Add snooze re-arm to due alarms`, not `added stuff`).
3. Verify before pushing:
   - **Web changes:**
     ```bash
     npm test         # logic tests
     npm run build    # must pass
     ```
   - **Mobile changes:**
     ```bash
     cd apps/mobile
     npm test             # Vitest logic tests
     npm run typecheck    # tsc --noEmit
     npm run lint         # Expo ESLint
     ```
     Also check visual changes in a web preview. Native changes (alarms,
     permissions, fonts, config plugins) need an EAS build: `npm run
     build:android`. Use `npx expo install <package>` for new dependencies.
4. Open a pull request against `main` with a short description of what changed and why.

## Rules of the web codebase

- **Design tokens only** — use the CSS variables in `src/styles.css`
  (`--accent`, `--ink-2`, `--line`, …). Never hardcode hex values outside
  `:root` / the dark-theme block.
- **No emoji in the UI** — icons come from `src/components/icons.jsx` (inline
  stroke SVGs). Add new icons there.
- **Every color maps to a state** — priority, done, overdue, calendar
  completion ratio. Don't introduce decorative color.
- **Data model** lives in `src/lib/tasks.js`; all persistence goes through
  `src/lib/storage.js` (localStorage, `kadi.*` keys). Keep it that way so
  backup/export keeps working.
- **Dates are local-time strings** (`YYYY-MM-DD`, `HH:MM`) — use the helpers
  in `src/lib/datetime.js`, never parse dates ad hoc.
- The alarm engine (`src/lib/alarms.js`) must stay pure and side-effect-free:
  it returns new alert state; the caller does notifications/sound.

## Rules of the native codebase

- **Design tokens only** — read colors from `useTheme()` and typography/layout
  tokens from `apps/mobile/src/lib/theme.ts`; never hardcode hex values in
  screens. Follow [`docs/design-system.md`](./docs/design-system.md) and reuse
  the primitives in `apps/mobile/src/components/ui/`.
- **Routing** — Expo Router routes live in `apps/mobile/src/app/`; keep
  components, hooks and utilities outside `src/app/`. There is no bottom tab
  bar: navigation lives in `OrbitMenu` / `OrbitDock`, and the alarm workspace
  (`/alarms`) combines the inline alarm form, search and alarm list.
- **Pure logic in `src/lib/`** — keep it free of native imports so Vitest can
  run it under Node, and add tests for new behavior.
- **Local-only by default** — no accounts, cloud sync or network dependencies.
  Backups must stay compatible with the web app's JSON format.
- **Preserve native alarms** — do not change the Android package
  (`com.kadi.notes`), alarm permissions, foreground service or notification
  actions without an EAS build to verify. Let Continuous Native Generation
  create `ios/` and `android/`; configure native behavior in `app.json` and
  `apps/mobile/plugins/`.
- **Keyboard handling** — the note editor must keep long notes scrolling above
  the keyboard.

## Deployment

### Web

GitHub Pages auto-deploys on every push to `main`
(`.github/workflows/deploy.yml`). Production builds can also be deployed to
ZCode Sites (see README):

```bash
npm run build
rm -rf .zcode-site/stage/dist && cp -r dist .zcode-site/stage/dist
zcode-site deploy .zcode-site/stage
```

### Native Android release

1. Bump `version`, `android.versionCode` in `apps/mobile/app.json`, the
   version in `apps/mobile/package.json` / `package-lock.json` and the fallback
   in `apps/mobile/src/app/(tabs)/settings.tsx`.
2. Update the APK name and release copy in the READMEs.
3. Commit and push, then build with `cd apps/mobile && npm run build:android`
   (EAS `preview` profile, APK).
4. Verify the APK package (`com.kadi.notes`), version, versionCode and signing
   certificate, then publish it as a GitHub Release with `gh release create`.
