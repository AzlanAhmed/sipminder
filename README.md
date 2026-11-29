# SipMinder

A minimal Android water-tracking app for hitting a 3 L daily goal (about 16 glasses) without forgetting. Random reminders nudge you throughout the day, and every sip can be logged in one tap — even straight from the notification.

## Download

Open the [Releases](https://github.com/AzlanAhmed/sipminder/releases) page on your phone, download `SipMinder.apk` from the latest release, and install it. Android will ask you to allow **Install unknown apps** — that is normal for a direct APK install.

A new APK is attached automatically on every push to `main`.

## Features

- **Random daily reminders** spread between your wake and sleep window (7:00 AM–10:00 PM by default), with a configurable count from 1–16 per day.
- **One-tap logging** for a glass, half glass, 500 ml bottle, or a custom amount. Tapping **Had a sip** on a notification logs a glass without opening the app; **Remind in 10m** snoozes it.
- **Live progress ring** showing millilitres and glasses toward the goal.
- **Streaks and a 7-day chart** so you can see the habit forming.
- **All data stays on the device** using `expo-sqlite`'s local key-value store. No account, no tracking.

## Build

GitHub Actions builds the APK automatically on every push to `main` and attaches it to the latest GitHub Release as `app-debug.apk`.

To build locally (needs Node 22.13+, JDK 17 and Android SDK 37):

```bash
npm install
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

APK output: `android/app/build/outputs/apk/release/app-release.apk`

## Configure

Open **Settings** in the app to change:

- reminders on/off, count per day, start/end window, sound
- daily goal and glass size
- test notification, reshuffle reminder times
- reset today or clear all history

Reminder times are generated randomly each time the app opens (or when you tap **Shuffle times**) and repeat daily until reshuffled. Expect roughly even spacing with natural jitter — not a fixed alarm clock schedule.

## Checks

```bash
npx expo-doctor
npx expo lint
npx tsc --noEmit
```
