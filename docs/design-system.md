# Kadi design system: Sage & Signal

The native app in `apps/mobile` uses one editorial system across every screen and
editor: a muted sage canvas, near-black olive ink, a single orange-red signal
colour, oversized monospaced numerals, full-bleed flat colour fields and hairline
rules. Cards, shadows, gradients and offset backing layers are deliberately
absent; the vertical hatch block survives only on the full-screen alarm.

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
  checkmarks, the circular arrow button and the two circular **When** dials.
- `shadow` and `shadowLg` are both elevation 0. Depth comes from rules and hatch,
  not from drop shadows. Controls and tiles sit flat on the canvas with no offset
  shadow layer, backing frame or raised container behind them.
- `Hatch` draws 1 px vertical strokes with a 3 px gap (26 lines by default) and
  clips overflow. It is visual ballast on the full-screen alarm, so keep it out
  of the accessibility tree.
- Content is capped at 760 px and centred, so tablets and foldables do not
  stretch the editorial column.
- Sections are full-bleed edge to edge. `Screen` applies no side gutter, so
  blocks, panels, rules, list rows and editor bars reach the screen edge; copy
  and controls inside each section carry their own 16 px inset instead.
- Home, Monitor and Settings open with the same square `BrandBar`: a sharp **K**
  tile and the Kadi wordmark, with an optional square action on the right
  (Monitor uses it for the calendar/list popup). There is no Settings shortcut
  or dot-matrix icon.
- Home, Alarm, Note, Monitor and Settings share flat full-bleed bands
  and straight rules. Controls are square: list buttons, close buttons, fields,
  toggles and calendar cells; circles are reserved for the two **When** dials
  and the summary arrow.
- Home is three equal edge-to-edge bands: brand and clock, orange **+**, and the
  dark date band. The clock tucks top-right below the brand, the **+** opens the
  stacked color-band navigation menu, and Notes, Monitor and Settings keep a
  small square **+** dock that opens the same menu. The task list and search live in the
  alarm workspace; the note list and search live behind the note editor's list
  icon.

## Primitives

| Primitive | File | Notes |
| --- | --- | --- |
| `Rule` | `ui/Editorial.tsx` | One-pixel divider; the default separator everywhere |
| `Hatch` | `ui/Editorial.tsx` | Dense vertical-line block used as ballast on the alarm screen |
| `DisplayNumber` | `ui/Editorial.tsx` | Oversized mono figure with a faded tail |
| `AlertPanel` | `ui/AlertPanel.tsx` | Full-bleed summary panel; dark or orange fill, outlined mark, circle arrow, 58 px figure, optional hatch |
| `BrandBar` | `ui/Screen.tsx` | Square **K** tile and Kadi wordmark with an optional action slot |
| `TopBar` | `ui/Screen.tsx` | Centred title bar with equal side slots for close and list buttons |
| `Screen` | `ui/Screen.tsx` | Safe area, scroll container, responsive width cap |
| `IconButton` | `ui/IconButton.tsx` | Square icon, close-chevron and `ListIconButton` (list icon with zero-padded count) |
| `NavMenu` | `NavMenu.tsx` | Full-width stacked color-band menu: Alarm, Home, Note, Monitor, Settings, sliding in from the right |
| `NavDock` | `NavDock.tsx` | Square **+** dock on Notes, Monitor and Settings that reopens the menu |
| `AlarmComposer` | `AlarmComposer.tsx` | Inline new-alarm form used by the alarm workspace |
| `MonthCalendar` | `MonthCalendar.tsx` | Monday-first month grid, status fills and shared `StatusLegend` |
| `WhenSheet` | `components/WhenSheet.tsx` | Two-dial date + time sheet for the alarm editor |

Supporting controls (`Button`, `Field`, `SearchBar`, `Segmented`, `SwitchRow`,
`EmptyState`, `ProgressRing`, `TaskRow`, `ToastHost`, `AlarmHost`) all consume
the same tokens.

## Screen recipes

- **Home:** three equal full-bleed bands. The top band holds the square `BrandBar`
  and the live 12-hour clock tucked top-right below the brand (last minute digit
  in `ink3`, AM/PM beside it). The middle band is the full-width orange **+**
  button with no side margins or corner marks; tapping it opens the stacked
  navigation menu. The bottom dark band anchors the date bottom-left as
  weekday, day numeral, month and year, with no border. There is no meta line,
  rule, masthead, notes shortcut, task list, search or bottom navigation.
- **Navigation menu:** five full-width edge-to-edge color bands stacked over the
  whole screen, each with the destination name on the left in display type and
  a single Feather icon on the right. From top to bottom: **Alarm** (signal
  orange, bell), **Home** (dark panel, home), **Note** (cream, edit), **Monitor**
  (muted sage, activity) and **Settings** (olive, settings). Each band slides in
  from the right edge with a short stagger, leaving no spiral, ring or hub.
  There is no offset shadow layer.
- **Alarm workspace:** the alarm form opens by default inside a top bar with a
  close chevron, the **Alarms** title and a top-right `ListIconButton` holding a
  zero-padded alarm count. The form keeps the clock trigger, **Task**,
  **Details**, the alarm and repeat switches, a full-width orange **Save alarm**
  bar at the bottom and no colour picker (new alarms auto-pick a palette tone).
  The list icon opens the alarm list with equal **Incoming** / **Done** tabs
  (Incoming first and selected by default), search above ruled task rows, and
  notification-tap highlighting that reveals the matching row and tab.
- **Notes list:** top bar with a close chevron, **Notes** title and count, search
  directly above ruled note rows (title, excerpt, edited time, row number).
  Reached from the note editor's list icon.
- **Note editor:** top bar with a close chevron, **New note** / **Note** title
  and a top-right `ListIconButton` holding the live note count. Below it: the
  title field over a hairline rule, a full-height body field that scrolls long
  notes above the keyboard, and a small footer with character count and delete.
  The orange **Save note** bar sits full-width at the bottom like the alarm
  form. There is no masthead or hatch. On a numbered line, pressing Tab finishes
  the marker (`1. `) and opens the next number (`2. `) on a new line.
- **Monitor:** square `BrandBar` with no Settings button; the top-right square
  calendar icon opens the full-screen popup holding the month calendar and the
  selected day's task list. The main screen keeps one full-bleed dark summary
  panel: top label `x/y this week`, big `missed/total` figure for 30 days, and
  `Missed / 30 days` caption, with no hatch or supporting copy. Below it, the
  18-week dot grid with the shared **All done / Partial / Missed** legend whose
  colours match the calendar. The completion-rate masthead, streak/best stats,
  figures, last-7-days bars, 30-day donut/line and their rules are gone.
- **Settings:** square `BrandBar` with no Settings button or dot matrix, a small
  `Settings / Kadi` label, then a full-width short dark band holding
  **Current version** and the version numeral. Below are the Appearance, Alerts,
  Sound & vibration and Data panels with sharp segmented controls and switches.
  There is no local-only block, phone icon, Tasks/Notes stat block or hatch.
- **Alarm editor:** ruled top bar, one tappable alarm-time trigger (display
  clock and clock icon), the existing **Task** and **Details (optional)**
  underline fields, color swatches, alarm and repeat switches, then delete.
  There are no "Alarm setup"/"Alarm time" headings, priority chips, separate
  date/time boxes, preview block or reminder lead-time chips. Tapping the clock
  opens the single `WhenSheet`: quick date chips (Today, Tomorrow, In a week), a
  horizontal date ribbon and two circular rotatable dials in the dark sheet. The
  left hour dial and right minute dial mirror each other, each showing seven
  values around the selected one at its inner edge, with `AM/PM` below and a
  Done action. The editor keeps `priority` and `remindBefore` on saved records
  for backup compatibility (`remindBefore` is stored as `0`).

## Icons and splash

The launcher icon is a sage field with an orange rounded square and a cream
check. The adaptive icon and splash use the sage canvas; the monochrome icon
stays monochrome for themed launchers. Android notifications use the signal
orange.

## Contributing

- Read colours from `useTheme()`; do not hard-code hex values in screens.
- Prefer full-bleed flat fields and hairline rules over cards, borders and shadows.
- Keep numerals in the mono face and tabular, except the home clock/date which
  use the Archivo Black display face.
- Use the square `BrandBar` on Home, Monitor and Settings; do not add a Settings
  shortcut. The 3x3 dot matrix is retired.
- Reach lists through their square list icons, not Home: alarm list from
  **Alarms**, note list from the note editor and notes archive.
- Keep touch targets at least 44x44 and give icon-only controls an accessible
  label.
