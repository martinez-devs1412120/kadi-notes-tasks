# Kadi design system: Sage & Signal

The native app in `apps/mobile` uses one editorial system across every screen and
editor: a muted sage canvas, near-black olive ink, a single orange-red signal
colour, oversized monospaced numerals, hairline rules and vertical hatch blocks.
Cards, shadows and decorative gradients are deliberately absent.

Tokens live in [`apps/mobile/src/lib/theme.ts`](../apps/mobile/src/lib/theme.ts).
Shared primitives live in [`apps/mobile/src/components/ui/`](../apps/mobile/src/components/ui).

## Palette

### Light

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#BEC1AF` | Canvas |
| `bgSoft` | `#B5B8A5` | Pressed and soft fills |
| `surface` | `#C7C9B8` | Raised surface |
| `surface2` | `#AEB19F` | Deep surface |
| `ink` | `#1F221A` | Primary type, dark panels |
| `ink2` | `#565B4A` | Secondary type |
| `ink3` | `#7D816F` | Faded digits and meta |
| `paper` | `#DDD6B8` | Warm accent |
| `alert` | `#DC5A3A` | Overdue, alerts and the Add action |
| `alertInk` | `#F7E9DC` | Type on alert panels |

Rules use `ink` at 24% (`line`) and 50% (`lineStrong`). Hatch strokes use `ink`
at 44%.

### Dark

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#14160F` | Canvas |
| `surface` | `#20231A` | Raised surface |
| `ink` | `#EDEBDD` | Primary type |
| `ink2` | `#B0B3A2` | Secondary type |
| `ink3` | `#808473` | Faded digits and meta |
| `panel` | `#0B0D08` | Local-only and summary blocks |
| `alert` | `#D95C3D` | Overdue, alerts and the Add action |
| `alertInk` | `#F8EADF` | Type on alert panels |

The orange signal colour is kept in both themes so alerts never lose their
meaning.

## Typography

- **UI type:** Inter 400/500/600/700/800/900 through
  `@expo-google-fonts/inter`.
- **Display type:** Archivo Black (400) through
  `@expo-google-fonts/archivo-black`, reserved for the home live clock, the home
  date-day numeral and the **K** brand mark.
- **Numerals:** the platform monospace face (`Menlo` on iOS, `monospace` on
  Android), bold and tabular. This is what makes the figures read like a printed
  budget sheet.
- **Display numeral:** `DisplayNumber` defaults to 72 px with a 1.02 line height
  and -5.5% tracking. The final digit is rendered in `ink3` (or `alertMuted` on
  orange) so the figure fades instead of ending hard.
- **Labels:** uppercase, 10-11 px, medium or semibold, with 1.5-2.5 px tracking.
- **Micro copy:** small, muted, sentence case. Never use display type for body
  copy.

## Layout

- Spacing scale: `4 / 8 / 12 / 16 / 22 / 32`.
- Radii are nearly square: `2 / 3 / 4 / 6`. Full pills are reserved for avatars,
  checkmarks, the Orbit menu circle/hub and the circular arrow button.
- `shadow` and `shadowLg` are both elevation 0. Depth comes from rules and hatch,
  not from drop shadows. Controls and tiles sit flat on the canvas with no offset
  shadow layer, backing frame or raised container behind them.
- `Hatch` draws 1 px vertical strokes with a 3 px gap (26 lines by default) and
  clips overflow. It is visual ballast, so keep it out of the accessibility tree.
- Content is capped at 760 px and centred, so tablets and foldables do not
  stretch the editorial column.
- Sections are full-bleed edge to edge. `Screen` applies no side gutter, so
  orange blocks, dark panels, rules, list rows and editor bars reach the
  screen edge; copy and controls inside each section carry their own 16 px
  inset instead.
- Content screens (Notes, Monitor, Settings) follow the same rhythm: `BrandHeader`
  (avatar left, 3x3 dot grid right), tracked date, page title, one display
  numeral, a rule, the content stack, then an orange `AlertPanel` when something
  needs attention.
- Home is the exception: the live clock sits above a single square orange **+**,
  the date strip sits below it, and there is no bottom bar. **+** opens the dark
  circular Orbit menu; Notes, Monitor and Settings keep a small square **+** dock
  that opens the same menu. The task list and search live in the alarm workspace
  instead of on Home.

## Primitives

| Primitive | File | Notes |
| --- | --- | --- |
| `Rule` | `ui/Editorial.tsx` | One-pixel divider; the default separator everywhere |
| `Hatch` | `ui/Editorial.tsx` | Dense vertical-line block used as ballast |
| `DisplayNumber` | `ui/Editorial.tsx` | Oversized mono figure with a faded tail |
| `AlertPanel` | `ui/AlertPanel.tsx` | Orange panel, outlined mark, translucent circle arrow, 58 px figure, cream hatch |
| `DotMatrix` | `ui/DotMatrix.tsx` | 3x3 mark in the top-right; opens Settings |
| `BrandHeader` | `ui/Screen.tsx` | Circular avatar, optional subtitle, dot grid |
| `Screen` | `ui/Screen.tsx` | Safe area, scroll container, responsive width cap |
| `PageTitle` | `ui/Screen.tsx` | Ruled heading for secondary screens |
| `OrbitMenu` | `OrbitMenu.tsx` | Dark circular spiral menu: Add alarm, Add note, Monitor, Settings plus a Home hub |
| `OrbitDock` | `OrbitDock.tsx` | Square **+** dock on Notes, Monitor and Settings that reopens the menu |
| `AlarmComposer` | `AlarmComposer.tsx` | Inline new-alarm form used by the alarm workspace |
| `WhenSheet` | `components/WhenSheet.tsx` | Rolling date + time sheet for the alarm editor |

Supporting controls (`Button`, `Field`, `SearchBar`, `Segmented`, `SwitchRow`,
`IconButton`, `EmptyState`, `ProgressRing`, `TaskRow`, `RailCharts`,
`MonthCalendar`, `ToastHost`, `AlarmHost`) all consume the same tokens.

## Screen recipes

- **Home:** live 12-hour clock with AM/PM in Archivo Black, a meta rule, a square
  orange **+** button and a three-cell date strip (weekday, day, month + year).
  The top bar holds the **K** mark and a notes-count shortcut to the Notes
  archive. There is no task list, search bar, masthead, stat block, overdue
  panel or bottom navigation.
- **Orbit menu:** full-screen dark circle. Tiles for **Add alarm** (orange),
  **Add note** (cream) and outlined **Monitor** / **Settings** unwind along a
  dotted spiral with staggered rotation, inside a slowly rotating dashed ring.
  The center hub is **Home**. Each tile shows only an icon and its name, on a
  flat fill or hairline border with no offset shadow layer.
- **Alarm workspace:** opens from **Add alarm** as a full-height modal: the
  inline new-alarm form (clock trigger, task, details, color, alarm/repeat
  switches, save), then the ruled **Alarm list**, the underline search and task
  rows. Notification taps land here and highlight the due row.
- **Notes:** note-count numeral, full-width orange **Quick capture** panel,
  underline search and numbered ruled note rows.
- **Monitor:** 30-day completion numeral, full-width orange **Missed / 30 days**
  panel, dark four-figure block, hatch-fill weekly bars, 30-day donut and line
  chart, 18-week dot grid and square month calendar.
- **Settings:** version numeral, full-width dark "No account. No cloud." block,
  sharp segmented controls, square toggles and underline fields.
- **Alarm editor:** ruled top bar, one tappable alarm-time trigger (display
  clock and clock icon), the existing **Task** and **Details (optional)**
  underline fields, color swatches, alarm and repeat switches, then delete.
  There are no "Alarm setup"/"Alarm time" headings, priority chips, separate
  date/time boxes, preview block or reminder lead-time chips. Tapping the clock
  opens the single `WhenSheet`: quick date chips (Today, Tomorrow, In a week)
  and four rolling columns (date, hour, minute, AM/PM) in the dark sheet with an
  orange selection band and a Done action. The editor keeps `priority` and
  `remindBefore` on saved records for backup compatibility (`remindBefore` is
  stored as `0`).
- **Note editor:** ruled top bar, display title, full-height body and footer;
  sections are flush to the edges with text inset 16 px. Long notes must keep
  scrolling above the keyboard.

## Icons and splash

The launcher icon is a sage field with an orange rounded square and a cream
check. The adaptive icon and splash use the sage canvas; the monochrome icon
stays monochrome for themed launchers. Android notifications use the signal
orange.

## Contributing

- Read colours from `useTheme()`; do not hard-code hex values in screens.
- Prefer `Rule` and `Hatch` over borders, cards and shadows.
- Keep numerals in the mono face and tabular, except the home clock/date which
  use the Archivo Black display face.
- Preserve the 3x3 dot grid as the shortcut to Settings.
- Keep touch targets at least 44x44 and give icon-only controls an accessible
  label.
