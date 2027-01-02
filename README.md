# Daytrack

A private habit, plan and task tracker for Android. It works completely offline: no account, no network access, no analytics, and no permissions needed to use it. Everything is stored on the phone.

Built with plain HTML, CSS and JavaScript (no framework, no bundler) and packaged for Android with [Capacitor](https://capacitorjs.com/).

> **Status:** release candidate. The logic is covered by automated tests and the screens by a headless-browser run, but the Android-specific behaviour (notifications, gestures, low-end performance) still needs testing on real phones. See [Status and known limitations](#status-and-known-limitations).

## Features

**Habits** (the first tab)
- **Today**: one compact row per habit that is due today, with a progress bar and a quick tick, `+ / −` or log button. A header shows how many are done.
- **Measure**, **Tick** and **Weekly** views with history grids: a 7-week table of amounts with averages and a best week, an 18-week heatmap with a legend and partial shading, and a week strip.
- Yes/No habits, several-times-a-day habits ("8 glasses of water"), measurable habits (km, pages, minutes), selected weekdays, and weekly goals ("3 times a week").
- Streaks, a 30-day rate, best streak, strongest and weakest weekday, and a per-habit stats sheet.
- **Skip** a day or **pause** a habit without breaking the streak.
- **Habits to avoid**: after choosing Yes / No or Measurable, choose **Build it** or **Avoid it**. An avoid habit is an ordinary habit with the same goals (every day, a limit per day, clean days a week, selected days), but it counts what happened: **Slip** (then **Undo**) on a Yes / No habit, or a + / − counter against an "at most" limit on a measurable one. A day is on track while nothing (or no more than the limit) is logged, and the streak, grids, rates and weekday stats all work as for any other habit. **I have a craving** (in the habit's menu) starts a five-minute wait and logs it. Habits to avoid stay out of the "x of y done" count, and have their own icons (cigarette, fast food, drinks and more).
- Cards fold to a single row; "Collapse all" folds them all.
- Starter templates on first launch.

**Plan**
- Swipe sideways to go to the previous or next day. The week strip shows a dot under days that have a note.
- A day timeline with wake-up and wind-down anchors, planned slots with durations, free-time gaps, and a "now" line.

**Tasks**
- Timeline and All-tasks views, priorities, lists, notes, due times and sub-tasks (edit in place, reorder, paste a list).
- Repeating tasks (daily, weekly, monthly, yearly, from the schedule or from the day you finish).
- **Swipe actions** you choose in Settings: complete, move to next day, archive or delete, each with Undo.
- A tap opens the task menu, including **Done today** for a task planned for a later day and a validated **Move back…**.
- **Reorder** with the Move up / Move down buttons in the task menu, or press and hold a task and drag it; dropping on another day moves it there (with Undo).
- **Swipe sideways** on the screen (or on a card whose swipe has no action) to switch between Timeline and All tasks; on Habits it moves between Today, Measure, Tick and Weekly, and in Expenses between Add, Stats, Entries and Repeat.
- A grip handle on each open task drags it at once; pressing and holding the card works too.
- **Start timer** on any task; the tracked time shows on the card.

**Building the APK on GitHub:** push the project to a GitHub repository (keep the hidden `.github` folder). Open the repository's **Actions** tab, open the latest run called *build*, wait for the green tick and download **test-apk** under Artifacts (a zip with the APK inside). The build is defined in `.github/workflows/build.yml`; it installs the packages, syncs the web files into the Android project, runs the unit tests (a failing test never blocks the APK) and builds the APK. With the `KEYSTORE_B64` and `KEYSTORE_PASSWORD` secrets set it also makes `play-bundle` (the .aab for Google Play).

**Design system** (`www/styles/`)
- `tokens.css` holds the fonts (Manrope for headings, Inter for text, both bundled so they work offline), the type scale, spacing, radii, motion and the semantic colour tokens (`--surface`, `--text`, `--primary`, `--success`, `--warning`, `--chart-1`..). The older short names (`--bg --card --ink --acc`) are kept and mapped onto the tokens, so the classic themes keep working.
- `themes.css` defines **Sage, Midnight, Lavender and Ocean**. "Follow phone" uses Sage by day and Midnight at night. Some greys and status colours are a little darker than the skill's starting palette so they reach 4.5:1; `test/design.test.js` checks this for every theme.
- `components.css` styles buttons (primary, secondary, ghost, destructive), inputs, cards, progress, badges, navigation and dialogs from the tokens only, and holds the responsive shell: a bottom bar on phones, an icon rail on tablets and a sidebar from 1024 px, with centred dialogs and multi-column cards on wide screens.
- Settings has a **Reduce motion** switch; the phone's own setting is respected too.

**Goals** (the fourth tab)
- A goal runs over **days, months, quarters or years** from a start date you choose (its end date is worked out for you), or between a **custom start and end date**. Icons, emojis and colours are one tap in a single row, with the full sets under More.
- A goal can have **steps** on the way (a 3-month certification with two basic certifications before the exam), each with an optional date, or none at all.
- Each goal has a progress bar for its steps (or for the time used when it has none), with a marker for where today falls, and a timeline of start, steps, today and end. Steps can be ticked, dated, removed (with Undo) and added at any time.
- **Reorder steps** by dragging the grip (or pressing and holding a step), or with Move up / Move down in the step menu. Steps with dates must stay in date order; a move that would break that is refused with a message saying which two steps clash. Steps without a date can go anywhere.
- **Swipe a step** to complete or delete it; what each direction does is set in Settings, under Goal steps (Complete, Delete or Nothing). Removing a step can be undone.
- **Reminders:** a notification at 09:00, 7 days before a goal ends and 3 days before each dated step (none once it is done). Tapping it opens the goal. They are scheduled together with the task reminders.
- **Show in Tasks:** a switch in the goal sheet (for the end date) and when adding a step (for its date, on by default). The goal or step then appears in the Tasks timeline on its day, where it can be ticked or tapped to open. A step's or goal's menu can turn it off later.
- Goals are also in the ☰ menu, under Plan and tasks.
- **Active** and **Done** lists, mark a goal done or reopen it, edit its length or start date, and delete with a confirmation and Undo. Goals are part of backups and of Clear data.

**Tools** (the ☰ menu, in collapsible groups)
- **Timer**: a stopwatch for quick tasks, with pause and resume, **laps and marks** (an optional note per lap, the split and total, fastest and slowest tagged, saved with the session), saved sessions, daily and weekly totals, and a live chip in the header. It keeps running if the app is closed.
- **Expenses**: record what you spend and what you receive, per **account** (cash, a bank, a credit card, a savings trust). With more than one account, a picker opens first and the account bar at the top switches between them or shows everything together, with each account's balance (opening balance plus received minus spent). The screen has four tabs so nothing needs a long scroll: **Add** (due recurring payments, today and this month, a compact form and your latest entries), **Stats** (spent, received and net for a day, week or month, by category, by payment method and per day), **Entries** (tap one to edit or delete) and **Repeat** (recurring payments). Amounts use small symbols instead of words and are shortened (Rs.1.25L) so they always fit. **Recurring payments** (a weekly saving, rent, a subscription) are created in the Repeat tab and track every occurrence as paid, due or skipped, with Pay early, Skip, Undo and an optional automatic mode. They are not tied to one account: you choose the account when you pay. In the Add form, **Paid to** lists them; picking one fills in the details and settles that occurrence. A recurring payment can start with an amount already paid before you began tracking it. When one month costs more, use **Other amount** on that payment: pay a different amount just this time, or make it the usual amount from now on. Categories are shown with a dot instead of an emoji, and accounts are chosen from square tiles. **Export** produces a CSV for today, this week, this month, this year or a custom range, for the current account or all of them. The currency is set in Settings.
- **Today card**: a picture of the day's timeline with finished and open items marked, to share or save (light, dark or your current theme).

**Everywhere**
- Undo for destructive or bulk actions.
- Optional reminders with **Done** and **Snooze** buttons on the notification.
- Ten colour themes, including **Pure black** and **Pure white**, applied before first paint.
- Back-up and restore as a file, with validation on restore.

## Privacy and data safety

- **No network.** The app declares no `INTERNET` permission, and a Content-Security-Policy in `www/index.html` blocks every network request.
- **No permission prompts** to use the app. Android only asks to show notifications if you pick a reminder, and everything else keeps working if you decline.
- **Passcode for expenses** (Settings → Money): a 4-digit code asked each time the expenses open, including the CSV export, and again after the app goes to the background. Only a salted hash is stored. It is a screen lock, not encryption, and backups are not locked. If the code is forgotten, "Forgot passcode?" erases the expenses (not habits or tasks) and removes the lock.
- **Clear data** (Settings → Your data): clear habits, tasks, plan slots and notes, the archive, the expenses of one account or of all accounts, recurring payments, timer sessions, or everything, each with a confirmation and Undo. Settings and the passcode are kept.
- **Storage** (Settings → Your data): shows how much space the data uses and how many expense entries it holds (up to 20,000 are kept), warns when it grows large, and offers a backup. Every **Clear** asks "Back up, then clear" or "Clear now".
- **Local storage only** (Android Preferences; `localStorage` in a browser). Two rolling backups are kept (`daytrack.bak1`, `daytrack.bak2`). If the main copy is damaged, the app recovers from them automatically and keeps the damaged copy as `daytrack.damaged`. If nothing readable exists, it refuses to overwrite anything.
- **Sharing is explicit.** Data leaves the device only when you tap Share on a plan, habit or backup. Android's own device backup may also copy app data to your Google account; see [PRIVACY.md](PRIVACY.md).

## Try it in a browser

No build step is needed. From the project folder:

```
npx serve www
```

Open the address it prints (usually `http://localhost:3000`) and switch to a phone-sized viewport in DevTools (F12, then Ctrl+Shift+M). You can also open `www/index.html` directly.

In a browser, data lives in `localStorage` under the keys `daytrack`, `daytrack.bak1`, `daytrack.bak2` and `daytrack.theme`; delete them to start fresh. Notifications and the native share sheet only work in the Android app.

## Tests and tools

```
npm test
```

runs the unit tests (`node --test`, Node 22 or newer; nothing to install). They load the real scripts into a sandbox with a stubbed DOM and cover scheduling and streaks, backup validation, storage recovery, reminders, repeating tasks, skip/pause, swipe and move rules, templates and theme legibility.

Developer tools (they need Chrome or Edge installed; none are part of the app):

| Command | What it does |
|---|---|
| `node tools/snapshot.js out.json` | Drives every screen and flow in headless Chrome from seeded data and writes the results. |
| `node tools/diff.js a.json b.json` | Compares two snapshot runs; use it to check a refactor changes no markup. |
| `node tools/shots.js <dir> <theme> [scene]` | Phone-sized screenshots of the main screens in any theme (for example `node tools/shots.js shots black`). |
| `node tools/perf.js` | Times the render functions with 30 habits and 3 years of history. |

## Project layout

```
www/            the whole app (plain scripts; load order is in index.html)
  boot.js       applies the saved theme before first paint
  core.js       state, storage and recovery, backup validation, schedule logic (no DOM)
  icons.js      icon paths (Material Icons)
  swipe.js      swipe gestures on task cards
  reorder.js    press-and-hold drag to reorder tasks and move them between days
  daycard.js    the shareable picture of a day (drawn on a canvas)
  timer.js      the stopwatch and its saved sessions
  money.js      expenses and money received, and their stats
  safety.js     the expenses passcode and the Clear data sheet
  avoid.js      habits to avoid: the Build / Avoid choice, the craving sheet and their icons
  drawer.js     the ☰ menu
  sheets.js     pickers, sheets, toasts, ask() confirmation and undoable()
  templates.js  starter habits
  form.js       the add/edit dialog and new-habit wizard
  views.js      Habits, Plan and Tasks HTML and render()
  goals.js      the Goals tab: list, timeline, goal and step sheets (the rules are in core.js)
  settings.js   themes and the settings dialog
  reminders.js  local notifications, Done and Snooze actions
  main.js       page-level events, back button, startup
  theme.css     all styling and the theme palettes
test/           unit tests
tools/          developer tools (above)
android/        the Capacitor Android project
.github/        CI workflow
```

### How it fits together

- **State** is one object, `db`, saved as a single JSON document. Every change calls `save()`, which writes the data and reschedules reminders.
- **Rendering** is string templates in `views.js`; `render()` rebuilds the current screen after each change. Date formatting and arithmetic are cached, so a full render takes a few milliseconds even with years of history.
- **Items** are habits and tasks in `db.items`. Key fields: `id`, `title`, `icon`, `color`, `type` (`check` or `measure`), `repeat` (`once`, `daily`, `days`, `week`), `date`, `target`, `unit`, `time`, `dur`, `remind`, `notes`, `subs`, `recur`, plus `log` (day → amount), `sd` (sub-task ticks), `skips`, `pauses`, `fold` and, for habits to avoid, `avoid` and `cravings`. A task is an item with `repeat: 'once'`.
- **Notes** are the `notes` field of the item, stored with everything else and included in backups.
- **Backups** are the same JSON, validated and normalized by `sanitize()` in `core.js` before anything is restored.
- **Themes**: add an entry to `THEMES` in `core.js` and a matching block in `theme.css`; `test/themes.test.js` checks they agree and are readable.
- **Changes that touch screens**: run `node tools/snapshot.js` before and after and diff the results.

## Build the Android app

Requirements: Node 22, Java 21 and the Android SDK (or just use the CI workflow below).

```
npm ci
npx cap sync android
cd android
./gradlew assembleDebug        # android/app/build/outputs/apk/debug/
```

The app id is `com.maverick.daytrack`. The minimum Android version is 7.0 (API 24).

### Continuous integration

`.github/workflows/build.yml` runs on every push: `npm test`, then a debug APK (artifact `test-apk`). The version code is set from the run number (`100 + run number`), so uploads always increase; local builds use `8` unless you pass `-PversionCode=N`.

### Publishing to Google Play

1. Make a signing key and keep it and its password safe:
   ```
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 upload.jks
   ```
2. In the GitHub repository, add the secrets `KEYSTORE_B64` (the base64 output) and `KEYSTORE_PASSWORD`, then run the workflow again. It produces `play-bundle` (an `.aab`).
3. In the Play Console create the app, upload the bundle, and add the privacy policy link, Data safety form, content rating, screenshots, a 512 px icon and a 1024×500 feature graphic.
4. New personal developer accounts must run a closed test with at least 12 testers for 14 days before production.
5. Fill in the contact email in `PRIVACY.md` first (it currently reads `ADD-YOUR-EMAIL`).

## Status and known limitations

- **Verified:** unit tests, a headless-Chrome run of every screen and flow, performance with large data, and that the page loads under the offline policy.
- **Not yet verified on real devices:** notification reminders and their Done/Snooze buttons, swipe gestures with a finger, behaviour on low-end phones and under aggressive battery savers, TalkBack and large-text accessibility, and the launch splash with the Pure-black theme.
- The data format has a single schema version (`v: 1`) and no migration step yet.
- The text is English only (dates follow the phone's language).
- Release builds are not minified.
- There is no crash reporting, by design: the app never uses the network.

## Licences

The app's own code has no licence file yet; add one before making the repository public. Fonts are under the SIL Open Font License (`www/fonts/OFL-*.txt`) and the icons are from Material Icons under the Apache License 2.0 (`www/ICONS-LICENSE.txt`).
