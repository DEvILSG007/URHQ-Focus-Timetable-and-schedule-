
export type DayOfWeek = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

export interface ScheduleEvent {
  id: string;
  day: DayOfWeek;
  title: string;
  subtitle?: string; // e.g., "Mix Ambience" or specific topic
  startTime: string; // HH:mm format, e.g., "08:00"
  endTime: string;   // HH:mm format
  category: 'science' | 'math' | 'language' | 'break' | 'lifestyle' | 'tuition';
  completed?: boolean;
  reminderMinutes?: number; // Minutes before event to notify
}

export interface UserProfile {
  name: string;
  avatarColor: string;
  xp: number;
  level: number;
}

export interface AnalyticsData {
  subject: string;
  hours: number;
  color: string;
}

export interface Goal {
  id: string;
  text: string;
  completed: boolean;
}
