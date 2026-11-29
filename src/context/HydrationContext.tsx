import * as Notifications from 'expo-notifications';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { computeStreaks, computeWeek } from '../lib/hydration';
import {
  ACTION_DRANK,
  ACTION_SNOOZE,
  cancelReminders,
  checkPermission,
  nextTimeFrom,
  requestPermission,
  scheduleReminders,
  scheduleSnooze,
  sendTestNotification,
  setNotificationSoundEnabled,
  setupNotifications,
  type PermissionState,
} from '../lib/notifications';
import {
  dateKey,
  loadLogs,
  loadSchedule,
  loadSettings,
  makeId,
  saveLogs,
  saveSettings,
  type DayLog,
  type EntrySource,
  type ScheduleInfo,
  type Settings,
} from '../lib/storage';

interface HydrationContextValue {
  settings: Settings;
  logs: Record<string, DayLog>;
  todayKey: string;
  todayLog: DayLog;
  todayMl: number;
  todayGlasses: number;
  goalGlasses: number;
  percent: number;
  streak: number;
  bestStreak: number;
  week: ReturnType<typeof computeWeek>;
  schedule: ScheduleInfo | null;
  nextReminder: string | null;
  permission: PermissionState;
  addDrink: (amountMl: number, source?: EntrySource) => void;
  undoLast: () => void;
  resetToday: () => void;
  clearAll: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  askForPermissions: () => Promise<PermissionState>;
  reschedule: () => Promise<void>;
  sendTest: () => Promise<void>;
}

const HydrationContext = createContext<HydrationContextValue | null>(null);

const emptyLog = (date: string): DayLog => ({ date, entries: [] });

export function HydrationProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [logs, setLogs] = useState<Record<string, DayLog>>(() => loadLogs());
  const [schedule, setSchedule] = useState<ScheduleInfo | null>(() => loadSchedule());
  const [permission, setPermission] = useState<PermissionState>('unknown');
  const [todayKey, setTodayKey] = useState(() => dateKey());

  const settingsRef = useRef(settings);
  const todayKeyRef = useRef(todayKey);
  const rescheduleRef = useRef<() => Promise<void>>(async () => undefined);
  const scheduleToken = useRef(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    todayKeyRef.current = todayKey;
  }, [todayKey]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveLogs(logs);
  }, [logs]);

  useEffect(() => {
    setupNotifications();
    checkPermission()
      .then(setPermission)
      .catch(() => setPermission('denied'));
  }, []);

  const addDrink = useCallback((amountMl: number, source: EntrySource = 'manual') => {
    const key = dateKey();
    setLogs((previous) => {
      const day = previous[key] ?? emptyLog(key);
      return {
        ...previous,
        [key]: {
          ...day,
          entries: [
            ...day.entries,
            { id: makeId(), amountMl, at: new Date().toISOString(), source },
          ],
        },
      };
    });
    setTodayKey(key);
  }, []);

  const undoLast = useCallback(() => {
    const key = dateKey();
    setLogs((previous) => {
      const day = previous[key];
      if (!day?.entries.length) return previous;
      return { ...previous, [key]: { ...day, entries: day.entries.slice(0, -1) } };
    });
  }, []);

  const resetToday = useCallback(() => {
    const key = dateKey();
    setLogs((previous) => ({ ...previous, [key]: emptyLog(key) }));
  }, []);

  const clearAll = useCallback(() => {
    setLogs({});
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((previous) => ({ ...previous, ...patch }));
  }, []);

  const reschedule = useCallback(async () => {
    const token = (scheduleToken.current += 1);
    const current = settingsRef.current;
    setNotificationSoundEnabled(current.soundEnabled);

    if (Platform.OS === 'web') return;

    if (current.remindersEnabled && permission === 'granted') {
      const info = await scheduleReminders(current);
      if (token === scheduleToken.current) setSchedule(info);
    } else {
      await cancelReminders();
      if (token === scheduleToken.current) setSchedule(null);
    }
  }, [permission]);

  useEffect(() => {
    rescheduleRef.current = reschedule;
  }, [reschedule]);

  useEffect(() => {
    if (permission !== 'unknown') void reschedule();
  }, [permission, reschedule]);

  const askForPermissions = useCallback(async () => {
    const next = await requestPermission();
    setPermission(next);
    return next;
  }, []);

  const sendTest = useCallback(async () => {
    await sendTestNotification(settingsRef.current);
  }, []);

  const handleResponse = useCallback(
    (response: Notifications.NotificationResponse) => {
      const { actionIdentifier } = response;
      if (actionIdentifier === ACTION_DRANK) {
        addDrink(settingsRef.current.glassMl, 'notification');
      } else if (actionIdentifier === ACTION_SNOOZE) {
        void scheduleSnooze(settingsRef.current);
      }
      void Notifications.clearLastNotificationResponseAsync?.();
    },
    [addDrink],
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) handleResponse(response);
      })
      .catch(() => undefined);
    return () => subscription.remove();
  }, [handleResponse]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const key = dateKey();
      if (key !== todayKeyRef.current) {
        setTodayKey(key);
        void rescheduleRef.current();
      }
    });
    return () => subscription.remove();
  }, []);

  const value = useMemo<HydrationContextValue>(() => {
    const day = logs[todayKey] ?? emptyLog(todayKey);
    const total = day.entries.reduce((sum, entry) => sum + entry.amountMl, 0);
    const goalGlasses = Math.max(1, Math.round(settings.goalMl / settings.glassMl));
    const percent = Math.min(1, total / settings.goalMl);
    const streakInfo = computeStreaks(logs, settings, todayKey);

    return {
      settings,
      logs,
      todayKey,
      todayLog: day,
      todayMl: total,
      todayGlasses: total / settings.glassMl,
      goalGlasses,
      percent,
      streak: streakInfo.current,
      bestStreak: streakInfo.best,
      week: computeWeek(logs, settings, todayKey),
      schedule,
      nextReminder:
        permission === 'granted' && settings.remindersEnabled
          ? nextTimeFrom(schedule?.times ?? [])
          : null,
      permission,
      addDrink,
      undoLast,
      resetToday,
      clearAll,
      updateSettings,
      askForPermissions,
      reschedule,
      sendTest,
    };
  }, [
    settings,
    logs,
    todayKey,
    schedule,
    permission,
    addDrink,
    undoLast,
    resetToday,
    clearAll,
    updateSettings,
    askForPermissions,
    reschedule,
    sendTest,
  ]);

  return <HydrationContext.Provider value={value}>{children}</HydrationContext.Provider>;
}

export function useHydration(): HydrationContextValue {
  const value = useContext(HydrationContext);
  if (!value) throw new Error('useHydration must be used inside HydrationProvider');
  return value;
}
