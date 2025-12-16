import { ScheduleEvent, AnalyticsData, UserProfile } from './types';

export const USERS: UserProfile[] = [
  { name: 'My HQ', avatarColor: 'bg-blue-600', xp: 0, level: 1 },
];

export const DAYS: { key: import('./types').DayOfWeek; label: string }[] = [
  { key: 'MON', label: 'MON' },
  { key: 'TUE', label: 'TUE' },
  { key: 'WED', label: 'WED' },
  { key: 'THU', label: 'THU' },
  { key: 'FRI', label: 'FRI' },
  { key: 'SAT', label: 'SAT' },
  { key: 'SUN', label: 'SUN' },
];

// Start with empty events so user can customize
export const SCHEDULE_DATA: ScheduleEvent[] = [];