import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Sun, Moon, Calendar as CalendarIcon, Download, 
  User, Check, Timer, Play, Music, BarChart2, Plus, Edit2, CheckCircle, Clock, CheckSquare, Trash2, Volume2, VolumeX
} from 'lucide-react';
import { USERS } from '../constants';
import { ScheduleEvent, Goal } from '../types';

interface SidebarProps {
  events?: ScheduleEvent[];
  currentEvent: ScheduleEvent | null;
  nextEvent: ScheduleEvent | null;
  onAddEvent: () => void;
  onStartFocus: () => void;
  dashboardName: string;
  setDashboardName: (name: string) => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
  is24HourFormat: boolean;
  toggleTimeFormat: () => void;
  goals: Goal[];
  onAddGoal: (text: string) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  isSoundEnabled: boolean;
  toggleSound: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  events = [], 
  currentEvent, 
  nextEvent, 
  onAddEvent, 
  onStartFocus,
  dashboardName,
  setDashboardName,
  isDarkMode,
  toggleTheme,
  is24HourFormat,
  toggleTimeFormat,
  goals,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  isSoundEnabled,
  toggleSound
}) => {
  const [currentUserIdx, setCurrentUserIdx] = useState(0);
  const [time, setTime] = useState(new Date());
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(dashboardName);
  const [newGoalText, setNewGoalText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const user = USERS[currentUserIdx];

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isEditingName && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditingName]);

  const handleNameSave = () => {
    if (tempName.trim()) {
      setDashboardName(tempName);
    } else {
      setTempName(dashboardName); 
    }
    setIsEditingName(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleNameSave();
    if (e.key === 'Escape') {
      setTempName(dashboardName);
      setIsEditingName(false);
    }
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newGoalText.trim()) {
      onAddGoal(newGoalText);
      setNewGoalText("");
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
        hour12: !is24HourFormat, 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
    });
  };

  // Helper for event times (strings like "14:30")
  const formatEventTime = (timeStr: string) => {
      if (is24HourFormat) return timeStr;
      const [h, m] = timeStr.split(':').map(Number);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`;
  };

  const calculateDayProgress = () => {
    const start = 0; // Midnight
    const end = 24 * 60; // Midnight next day
    const current = time.getHours() * 60 + time.getMinutes();
    const percent = Math.min(Math.max(((current - start) / (end - start)) * 100, 0), 100);
    return percent;
  };

  // Helper to parse time string "HH:mm" to minutes
  const getMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  // Dynamic Analytics Calculation
  const analyticsData = useMemo(() => {
    const stats: Record<string, { hours: number, color: string }> = {};

    events.forEach(event => {
        const start = getMinutes(event.startTime);
        const end = getMinutes(event.endTime);
        const durationHours = Math.max((end - start) / 60, 0);
        
        if (!stats[event.title]) {
            let color = 'bg-gray-500';
            switch(event.category) {
                case 'science': color = 'bg-blue-500'; break;
                case 'math': color = 'bg-cyan-500'; break;
                case 'language': color = 'bg-purple-500'; break;
                case 'tuition': color = 'bg-violet-500'; break;
                case 'break': color = 'bg-rose-500'; break;
                case 'lifestyle': color = 'bg-amber-500'; break;
            }
            stats[event.title] = { hours: 0, color };
        }
        stats[event.title].hours += durationHours;
    });

    return Object.entries(stats).map(([subject, data]) => ({
        subject,
        hours: Math.round(data.hours * 10) / 10,
        color: data.color
    })).sort((a, b) => b.hours - a.hours); 
  }, [events]);

  return (
    <div className="w-full lg:w-[340px] flex-shrink-0 flex flex-col gap-6 p-4 lg:p-6 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 h-full overflow-y-auto transition-colors duration-200">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="flex-1 mr-4">
          <div className="flex items-center gap-2 group">
            <span className="w-3 h-3 flex-shrink-0 rounded-full bg-blue-600 animate-pulse"></span>
            
            {isEditingName ? (
              <div className="flex items-center gap-2 w-full">
                <input
                  ref={inputRef}
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onBlur={handleNameSave}
                  onKeyDown={handleKeyDown}
                  className="text-2xl font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-slate-800 rounded px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button onClick={handleNameSave} className="text-green-600 hover:text-green-700 dark:text-green-400">
                  <CheckCircle size={20} />
                </button>
              </div>
            ) : (
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2 truncate cursor-pointer hover:opacity-80" onClick={() => setIsEditingName(true)}>
                {dashboardName}
                <Edit2 size={16} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h1>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 italic">"The only way to do great work is to love what you do."</p>
        </div>
        <div className="flex gap-1">
           <button 
             onClick={toggleSound}
             title="Toggle Sound"
             className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 dark:text-gray-300 transition-colors"
           >
             {isSoundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
           </button>
           <button 
             onClick={toggleTimeFormat}
             title="Toggle 12h/24h"
             className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 dark:text-gray-300 transition-colors flex items-center justify-center font-bold text-xs w-9 h-9"
           >
             {is24HourFormat ? '24' : '12'}
           </button>
           <button 
             onClick={toggleTheme}
             title="Toggle Theme"
             className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 dark:text-gray-300 transition-colors"
           >
             {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
           </button>
        </div>
      </div>

      {/* Main Clock Card */}
      <div className="bg-[#0F172A] dark:bg-slate-950 text-white rounded-3xl p-6 relative overflow-hidden shadow-xl shadow-blue-900/10 dark:shadow-black/40">
        <div className="relative z-10">
            <div className="text-xs font-medium text-gray-400 mb-1">CURRENT TIME</div>
            <div className="text-3xl font-mono font-bold tracking-wider mb-4">
            {formatTime(time)}
            </div>

            <div className="mb-2">
                <div className="flex items-center gap-2 mb-1">
                    <div className={`w-2 h-2 rounded-full ${currentEvent ? 'bg-green-400' : 'bg-gray-400'}`}></div>
                    <span className="font-semibold text-lg">{currentEvent ? currentEvent.title : 'Free Time'}</span>
                </div>
                {/* Progress Bar */}
                <div className="h-1.5 w-full bg-gray-700 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-green-500 rounded-full transition-all duration-1000"
                        style={{ width: `${calculateDayProgress()}%` }}
                    ></div>
                </div>
            </div>

            <div className="flex justify-between items-end mt-4 text-xs text-gray-400">
                <span>{currentEvent ? 'In Progress' : 'Resting'}</span>
                <div className="text-right">
                    <span className="block text-white">Lvl {user.level} • {user.xp} XP</span>
                </div>
            </div>
        </div>
        {/* Decorative glow */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl"></div>
      </div>

      {/* Coming Up Next */}
      <div className="border border-l-4 border-gray-100 dark:border-slate-800 border-l-indigo-500 dark:border-l-indigo-500 rounded-xl p-4 bg-white dark:bg-slate-900 shadow-sm">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Coming up next</div>
        <div className="font-bold text-gray-800 dark:text-gray-200">
            {nextEvent ? `${nextEvent.title} @ ${formatEventTime(nextEvent.startTime)}` : 'No upcoming events'}
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button 
          onClick={onAddEvent}
          className="flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-xl font-medium transition-colors shadow-lg shadow-blue-500/20"
        >
            <Plus size={18} /> Add Event
        </button>
        <button 
          onClick={onStartFocus}
          className="flex items-center justify-center gap-2 bg-[#1E293B] hover:bg-[#334155] dark:bg-slate-800 dark:hover:bg-slate-700 text-white py-3 rounded-xl font-medium transition-colors shadow-lg shadow-gray-900/20"
        >
           <Play size={18} fill="currentColor" /> Start Focus
        </button>
      </div>

      {/* Goal Checklist */}
      <div className="border border-gray-100 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900 shadow-sm">
         <div className="flex items-center gap-2 mb-3 text-gray-400 text-xs font-bold tracking-wider uppercase">
            <CheckSquare size={14} /> DAILY GOALS
         </div>
         
         <div className="space-y-2 mb-3">
            {goals.map(goal => (
                <div key={goal.id} className="flex items-start gap-2 group">
                    <input 
                        type="checkbox" 
                        checked={goal.completed} 
                        onChange={() => onToggleGoal(goal.id)}
                        className="mt-1 cursor-pointer rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className={`flex-1 text-sm ${goal.completed ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-300'}`}>
                        {goal.text}
                    </span>
                    <button 
                        onClick={() => onDeleteGoal(goal.id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            ))}
            {goals.length === 0 && <div className="text-xs text-gray-400 italic">No goals set for today.</div>}
         </div>

         <form onSubmit={handleGoalSubmit} className="flex gap-2">
            <input 
                type="text" 
                placeholder="Add new goal..." 
                className="flex-1 text-sm bg-gray-50 dark:bg-slate-800 dark:text-white border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
            />
            <button type="submit" className="p-2 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors">
                <Plus size={16} />
            </button>
         </form>
      </div>

      {/* Analytics */}
      <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
        <div className="flex items-center gap-2 mb-4 text-gray-400 text-xs font-bold tracking-wider uppercase">
            WEEKLY ANALYTICS
        </div>
        <div className="space-y-3">
            {analyticsData.length > 0 ? (
                analyticsData.map((item) => (
                    <div key={item.subject} className="flex items-center justify-between group">
                        <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${item.color}`}></div>
                            <span className="text-sm font-medium text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white truncate max-w-[150px]">{item.subject}</span>
                        </div>
                        <span className="text-sm font-bold text-gray-900 dark:text-white">{item.hours}h</span>
                    </div>
                ))
            ) : (
                <div className="text-sm text-gray-400 italic">Add events to see your analytics.</div>
            )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;