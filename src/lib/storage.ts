import Storage from 'expo-sqlite/kv-store';

export type EntrySource = 'manual' | 'notification';

export interface DrinkEntry {
  id: string;
  amountMl: number;
  at: string;
  source: EntrySource;
}

export interface DayLog {
  date: string;
  entries: DrinkEntry[];
}

export interface Settings {
  goalMl: number;
  glassMl: number;
  remindersEnabled: boolean;
  remindersPerDay: number;
  windowStart: string;
  windowEnd: string;
  soundEnabled: boolean;
}

export interface ScheduleInfo {
  date: string;
  times: string[];
  ids: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  goalMl: 3000,
  glassMl: 188,
  remindersEnabled: true,
  remindersPerDay: 12,
  windowStart: '07:00',
  windowEnd: '22:00',
  soundEnabled: true,
};

const SETTINGS_KEY = 'sip.settings.v1';
const LOGS_KEY = 'sip.logs.v1';
const SCHEDULE_KEY = 'sip.schedule.v1';

function read(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    // Storage is unavailable in some preview environments.
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // Storage is unavailable in some preview environments.
  }
}

export function dateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function makeId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function loadSettings(): Settings {
  const raw = read(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadLogs(): Record<string, DayLog> {
  const raw = read(LOGS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, DayLog>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLogs(logs: Record<string, DayLog>): void {
  write(LOGS_KEY, JSON.stringify(logs));
}

export function loadSchedule(): ScheduleInfo | null {
  const raw = read(SCHEDULE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ScheduleInfo;
  } catch {
    return null;
  }
}

export function saveSchedule(schedule: ScheduleInfo | null): void {
  write(SCHEDULE_KEY, schedule ? JSON.stringify(schedule) : 'null');
}
