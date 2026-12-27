# Qirosophy for Android

The Android app is the web app from the repository root in a native shell. It has no internet permission: the prints, line finding, readings and PDF are all made on the phone.

- Works on Android 10 and later
- **Take photo** opens the phone's camera app, and **Choose photo** opens its picker
- Saved prints and PDFs go to the Downloads folder

## Build it

You need JDK 17 or later and the Android SDK (platform 36), with `ANDROID_HOME` set.

```sh
cd android
./gradlew assembleDebug
```

The APK is written to `app/build/outputs/apk/debug/`. Each build copies the web app from the repository root, so there is nothing to keep in sync. The build stops if the web app loads a script, style or font from the network, because the Android app could not reach it.

## Make a release

Raise `versionCode` and `versionName` in `app/build.gradle`. Put the release key and `keystore.properties` in this folder, then run `./gradlew assembleRelease`. Git ignores both files, so never add them by hand. Android accepts an update only if it is signed with the same key as the installed app.

## Files

| Path | What it holds |
| --- | --- |
| `app/src/main/java/app/qirosophy/MainActivity.java` | The web view, camera, photo picker and saving |
| `app/src/main/bridge/android.js` | Sends the web app's saved files to the phone |
| `app/build.gradle` | Build settings and the step that copies the web app |
