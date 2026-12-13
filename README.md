# Daytrack: build and publish
1. Push this whole folder to GitHub (GitHub Desktop keeps the hidden .github folder).
2. Actions tab > build > download test-apk and install it on your phone.
3. Make a signing key (keep it and the password safe):
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 upload.jks
4. Settings > Secrets and variables > Actions: add KEYSTORE_B64 and KEYSTORE_PASSWORD, run again, download play-bundle (.aab).
5. Play Console: create the app, upload the .aab, add the privacy policy link, Data safety, content rating, screenshots, 512px icon, 1024x500 feature graphic.
6. New personal accounts: closed test with 12+ testers for 14 days before production.
For each update, raise versionCode in android/app/build.gradle.
