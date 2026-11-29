import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';
import { Platform } from 'react-native';
import {
  clamp,
} from './hydration';
import {
  dateKey,
  loadSchedule,
  saveSchedule,
  type ScheduleInfo,
  type Settings,
} from './storage';

export const CHANNEL_ID = 'sip-reminders';
export const CATEGORY_ID = 'sipwater';
export const ACTION_DRANK = 'drank';
export const ACTION_SNOOZE = 'snooze';

export type PermissionState = 'granted' | 'denied' | 'unknown';

const TITLES = [
  'Time for a sip 💧',
  'Hydration check',
  'A quick glass of water?',
  'Keep your 3 L going',
  'Small sip, big win',
  'Water break!',
];

const BODIES = [
  'Take 30 seconds and finish a glass.',
  'Your body will thank you for this one.',
  'A little water goes a long way.',
  'You are closer to your goal than you think.',
  'Drink a glass, then get back to it.',
  'Log it when you are done — every sip counts.',
];

const isNative = Platform.OS !== 'web';
let soundEnabled = true;

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const pad = (value: number): string => String(value).padStart(2, '0');

export function setNotificationSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function setupNotifications(): void {
  if (!isNative) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: soundEnabled,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Water reminders',
      description: 'Gentle nudges to reach your daily water goal',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 200, 200],
      lightColor: '#3AD9F2',
    });
  }

  void Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    {
      identifier: ACTION_DRANK,
      buttonTitle: 'Had a sip',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SNOOZE,
      buttonTitle: 'Remind in 10m',
      options: { opensAppToForeground: false },
    },
  ]);
}

export async function checkPermission(): Promise<PermissionState> {
  if (!isNative) return 'denied';
  const status = await Notifications.getPermissionsAsync();
  const granted =
    status.granted ||
    status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  return granted ? 'granted' : 'denied';
}

export async function requestPermission(): Promise<PermissionState> {
  if (!isNative) return 'denied';
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  const status = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  const granted =
    status.granted ||
    status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  return granted ? 'granted' : 'denied';
}

async function ensureExactAlarms(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const status = await Notifications.getExactAlarmPermissionsAsync();
  if (!status.granted && status.canAskAgain) {
    try {
      await Notifications.requestExactAlarmPermissionsAsync();
    } catch {
      // The user dismissed the exact-alarm settings screen.
    }
  }
}

export function parseMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Spreads reminders evenly across the waking window, with random jitter. */
export function generateRandomTimes(settings: Settings): string[] {
  const start = clamp(parseMinutes(settings.windowStart), 0, 23 * 60 + 59);
  const end = clamp(parseMinutes(settings.windowEnd), start + 60, 24 * 60 - 1);
  const count = clamp(Math.round(settings.remindersPerDay), 1, 16);
  const step = (end - start) / count;

  const minutes: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const center = start + step * (index + 0.5);
    const jitter = (Math.random() - 0.5) * step * 0.7;
    minutes.push(Math.round(clamp(center + jitter, start, end)));
  }
  minutes.sort((a, b) => a - b);

  const unique: string[] = [];
  for (const minute of minutes) {
    const previous = unique.length ? parseMinutes(unique[unique.length - 1]) : -1;
    unique.push(`${pad(Math.floor(Math.max(minute, previous + 1) / 60))}:${pad(Math.max(minute, previous + 1) % 60)}`);
  }
  return unique;
}

export async function cancelReminders(): Promise<void> {
  if (!isNative) return;
  const saved = loadSchedule();
  if (saved?.ids?.length) {
    await Promise.all(
      saved.ids.map((id) =>
        Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined),
      ),
    );
  }
  saveSchedule(null);
}

export async function scheduleReminders(settings: Settings): Promise<ScheduleInfo | null> {
  if (!isNative) return null;
  await cancelReminders();

  const permitted = await checkPermission();
  if (!permitted || !settings.remindersEnabled) return null;

  await ensureExactAlarms();
  setNotificationSoundEnabled(settings.soundEnabled);

  const times = generateRandomTimes(settings);
  const ids: string[] = [];

  for (const time of times) {
    const [hour, minute] = time.split(':').map(Number);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: pick(TITLES),
        body: pick(BODIES),
        sound: settings.soundEnabled ? 'default' : false,
        categoryIdentifier: CATEGORY_ID,
        data: { kind: 'water-reminder', amountMl: settings.glassMl },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: CHANNEL_ID,
      },
    });
    ids.push(id);
  }

  const info: ScheduleInfo = { date: dateKey(), times, ids };
  saveSchedule(info);
  return info;
}

export async function sendTestNotification(settings: Settings): Promise<void> {
  if (!isNative) return;
  setNotificationSoundEnabled(settings.soundEnabled);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Test sip reminder 💧',
      body: 'This is what your reminders will look like.',
      sound: settings.soundEnabled ? 'default' : false,
      categoryIdentifier: CATEGORY_ID,
      data: { kind: 'water-test', amountMl: settings.glassMl },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
    },
  });
}

export async function scheduleSnooze(settings: Settings): Promise<void> {
  if (!isNative) return;
  setNotificationSoundEnabled(settings.soundEnabled);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Sip reminder — again 💧',
      body: 'A quick glass now, then you are back on track.',
      sound: settings.soundEnabled ? 'default' : false,
      categoryIdentifier: CATEGORY_ID,
      data: { kind: 'water-snooze', amountMl: settings.glassMl },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10 * 60,
    },
  });
}

export function nextTimeFrom(times: string[], now: Date = new Date()): string | null {
  if (!times.length) return null;
  const current = now.getHours() * 60 + now.getMinutes();
  return times.find((time) => parseMinutes(time) > current) ?? times[0];
}
