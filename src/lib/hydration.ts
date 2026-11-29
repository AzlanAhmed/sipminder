import { dateKey, type DayLog, type Settings } from './storage';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const formatMl = (ml: number): string => Math.round(ml).toLocaleString('en-US');

export function formatTimeLabel(value: string): string {
  const [hours, minutes] = value.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export const totalFor = (log?: DayLog): number =>
  log?.entries.reduce((sum, entry) => sum + entry.amountMl, 0) ?? 0;

export interface Streaks {
  current: number;
  best: number;
}

export function computeStreaks(
  logs: Record<string, DayLog>,
  settings: Settings,
  today: string,
): Streaks {
  const keys = Object.keys(logs)
    .filter((key) => totalFor(logs[key]) >= settings.goalMl)
    .sort();

  let best = 0;
  let run = 0;
  let previous: Date | null = null;
  for (const key of keys) {
    const current = new Date(`${key}T12:00:00`);
    if (previous && (current.getTime() - previous.getTime()) / 86400000 === 1) {
      run += 1;
    } else {
      run = 1;
    }
    best = Math.max(best, run);
    previous = current;
  }

  let currentStreak = 0;
  const cursor = new Date(`${today}T12:00:00`);
  if (totalFor(logs[today]) < settings.goalMl) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (totalFor(logs[dateKey(cursor)]) >= settings.goalMl) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { current: currentStreak, best };
}

export interface WeekStats {
  days: { key: string; total: number; label: string }[];
  total: number;
  average: number;
  completed: number;
}

const WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function computeWeek(
  logs: Record<string, DayLog>,
  settings: Settings,
  today: string,
): WeekStats {
  const end = new Date(`${today}T12:00:00`);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(end);
    date.setDate(end.getDate() - (6 - index));
    const key = dateKey(date);
    return {
      key,
      total: totalFor(logs[key]),
      label: WEEK_LABELS[date.getDay()],
    };
  });
  const total = days.reduce((sum, day) => sum + day.total, 0);
  return {
    days,
    total,
    average: total / 7,
    completed: days.filter((day) => day.total >= settings.goalMl).length,
  };
}

export function encouragement(percent: number): { title: string; body: string } {
  if (percent >= 1) {
    return {
      title: 'Goal complete!',
      body: 'You showed up for yourself today. Nice work.',
    };
  }
  if (percent >= 0.75) {
    return { title: 'Almost there', body: 'Just a couple more sips to finish strong.' };
  }
  if (percent >= 0.4) {
    return { title: 'Nice momentum', body: 'Keep the sips coming — you are on track.' };
  }
  if (percent > 0) {
    return { title: 'Good start', body: 'One glass at a time. You have got this.' };
  }
  return { title: 'Start with one sip', body: 'Your 3 L day starts with a single glass.' };
}
