# Daytrack: build and publish
1. Push this whole folder to GitHub (GitHub Desktop keeps the hidden .github folder).
2. Actions tab > build > download test-apk and install it on your phone.
3. Make a signing key (keep it and the password safe):
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 upload.jks
4. Settings > Secrets and variables > Actions: add KEYSTORE_B64 and KEYSTORE_PASSWORD, run again, download play-bundle (.aab).
5. Play Console: create the app, upload the .aab, add the privacy policy link, Data safety, content rating, screenshots, 512px icon, 1024x500 feature graphic.
6. New personal accounts: closed test with 12+ testers for 14 days before production.
The CI build sets versionCode automatically (100 + the run number), and runs `npm test` first. Local builds use 8 unless you pass `-PversionCode=N`.

## Code layout (www/)
Plain scripts, no build step. Load order is in `index.html`.
- `core.js` state, storage, backup validation (`sanitize`), schedule logic (`due`, `streak`, stats). No DOM work.
- `icons.js` icon paths. `templates.js` starter habits (first launch and empty screen). `sheets.js` pickers, sheets, toasts, `ask()` confirmation and `undoable()`.
- `form.js` the add/edit dialog and new-habit wizard. `views.js` Habits / Plan / Tasks HTML and `render()`.
- `boot.js` applies the saved theme before first paint. `settings.js` (themes, settings dialog), `reminders.js`, `main.js` (events, back button, startup).
- Themes: add one to `THEMES` in `core.js` and a matching block in `theme.css`; `test/themes.test.js` checks they agree and are legible.

## Tests
- `npm test` runs the unit tests for the schedule, backup and reminder logic (`test/`).
- `node tools/snapshot.js out.json` renders every screen in headless Chrome from seeded data; `node tools/diff.js a.json b.json` compares two runs. Use them to check a refactor changes no markup.

## Offline and data safety
- No `INTERNET` permission, and a Content-Security-Policy (`index.html`) that blocks every network request.
- No permission is needed to use the app. Android asks to show notifications only when someone first picks a reminder.
- Data is stored in the app's private storage. Two rolling local backups (`daytrack.bak1`, `daytrack.bak2`) are kept, and a damaged main copy is recovered from them automatically; the unreadable copy is kept as `daytrack.damaged`. If nothing readable exists the app refuses to overwrite it.
- Backups shared from Settings are validated on restore, and a restore can be undone.
