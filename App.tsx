import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Calendar from './components/Calendar';
import { ScheduleEvent, DayOfWeek, Goal } from './types';
import { DAYS } from './constants';
import { X, Clock, Play, Pause, RotateCcw, Trash2, Settings, Coffee, Brain, Bell } from 'lucide-react';

function App() {
  // State Initialization with localStorage
  const [events, setEvents] = useState<ScheduleEvent[]>(() => {
    const saved = localStorage.getItem('hq_events');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem('hq_goals');
    return saved ? JSON.parse(saved) : [];
  });

  const [dashboardName, setDashboardName] = useState(() => {
    return localStorage.getItem('hq_name') || "My HQ";
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('hq_theme');
    return saved === 'dark';
  });

  const [is24HourFormat, setIs24HourFormat] = useState(() => {
    const saved = localStorage.getItem('hq_time_format');
    return saved === '24h';
  });

  const [isSoundEnabled, setIsSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('hq_sound');
    return saved !== 'false';
  });

  const [currentEvent, setCurrentEvent] = useState<ScheduleEvent | null>(null);
  const [nextEvent, setNextEvent] = useState<ScheduleEvent | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Modals
  const [showEventModal, setShowEventModal] = useState(false);
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // New Event Form State - Adjusted for Multi-day
  const [formData, setFormData] = useState({
    title: '',
    days: ['MON'] as DayOfWeek[],
    startTime: '09:00',
    endTime: '10:00',
    category: 'science' as ScheduleEvent['category'],
    reminderMinutes: 0 // Default none
  });

  const lastPlayedMinute = useRef<number>(-1);

  // Persistence Effects
  useEffect(() => {
    localStorage.setItem('hq_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('hq_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('hq_name', dashboardName);
  }, [dashboardName]);

  useEffect(() => {
    localStorage.setItem('hq_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('hq_time_format', is24HourFormat ? '24h' : '12h');
  }, [is24HourFormat]);

  useEffect(() => {
    localStorage.setItem('hq_sound', isSoundEnabled ? 'true' : 'false');
  }, [isSoundEnabled]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);
  const toggleTimeFormat = () => setIs24HourFormat(!is24HourFormat);
  const toggleSound = () => setIsSoundEnabled(!isSoundEnabled);

  // Sound Notification Logic
  const playNotification = () => {
    if (!isSoundEnabled) return;
    try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        // Simple "ding" sound
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.5);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    } catch (e) { console.error("Audio error:", e); }
  };

  // Monitor time for event starts and reminders
  useEffect(() => {
    const checkNotifications = () => {
        const now = new Date();
        const currentMinute = now.getHours() * 60 + now.getMinutes();
        
        // Prevent playing multiple times in the same minute
        if (currentMinute === lastPlayedMinute.current) return;

        const daysMap: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const currentDayKey = daysMap[now.getDay()];

        // Check for event starts
        const hasEventStarting = events.some(e => {
            if (e.day !== currentDayKey) return false;
            const [h, m] = e.startTime.split(':').map(Number);
            return (h * 60 + m) === currentMinute;
        });

        // Check for reminders
        const hasReminderTrigger = events.some(e => {
            if (e.day !== currentDayKey || !e.reminderMinutes || e.reminderMinutes <= 0) return false;
            const [h, m] = e.startTime.split(':').map(Number);
            const eventStartMin = h * 60 + m;
            return (eventStartMin - e.reminderMinutes) === currentMinute;
        });
        
        if (hasEventStarting || hasReminderTrigger) {
            playNotification();
            lastPlayedMinute.current = currentMinute;
        }
    };

    const interval = setInterval(checkNotifications, 5000); // Check every 5s
    return () => clearInterval(interval);
  }, [events, isSoundEnabled]);


  // Goal Handlers
  const handleAddGoal = (text: string) => {
    setGoals([...goals, { id: Date.now().toString(), text, completed: false }]);
  };

  const handleToggleGoal = (id: string) => {
    setGoals(goals.map(g => g.id === id ? { ...g, completed: !g.completed } : g));
  };

  const handleDeleteGoal = (id: string) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  const handleOpenAdd = () => {
      setEditingId(null);
      setFormData({
        title: '',
        days: ['MON'],
        startTime: '09:00',
        endTime: '10:00',
        category: 'science',
        reminderMinutes: 0
      });
      setShowEventModal(true);
  };

  const handleOpenEdit = (event: ScheduleEvent) => {
      setEditingId(event.id);
      setFormData({
          title: event.title,
          days: [event.day], 
          startTime: event.startTime,
          endTime: event.endTime,
          category: event.category,
          reminderMinutes: event.reminderMinutes || 0
      });
      setShowEventModal(true);
  };

  const toggleDaySelection = (day: DayOfWeek) => {
      if (formData.days.includes(day)) {
          if (formData.days.length > 1) { 
             setFormData(prev => ({ ...prev, days: prev.days.filter(d => d !== day) }));
          }
      } else {
          setFormData(prev => ({ ...prev, days: [...prev.days, day] }));
      }
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
        // Copy logic for updating events
        const updatedEvent = events.map(ev => ev.id === editingId ? { 
            ...ev, 
            title: formData.title,
            day: formData.days[0],
            startTime: formData.startTime,
            endTime: formData.endTime,
            category: formData.category,
            reminderMinutes: formData.reminderMinutes
        } : ev);
        setEvents(updatedEvent);

        // If user selected MORE days during edit, generate new events
        if (formData.days.length > 1) {
             const newEvents: ScheduleEvent[] = [];
             formData.days.slice(1).forEach(d => {
                 newEvents.push({
                    id: Date.now().toString() + Math.random(),
                    title: formData.title,
                    day: d,
                    startTime: formData.startTime,
                    endTime: formData.endTime,
                    category: formData.category,
                    reminderMinutes: formData.reminderMinutes
                 });
             });
             setEvents([...updatedEvent, ...newEvents]);
        }
    } else {
        // Create new
        const newEvents: ScheduleEvent[] = formData.days.map(d => ({
            id: Date.now().toString() + Math.random(),
            title: formData.title,
            day: d,
            startTime: formData.startTime,
            endTime: formData.endTime,
            category: formData.category,
            reminderMinutes: formData.reminderMinutes
        }));
        setEvents([...events, ...newEvents]);
    }
    setShowEventModal(false);
  };

  const handleDeleteEvent = () => {
    if (editingId) {
        setEvents(events.filter(ev => ev.id !== editingId));
        setShowEventModal(false);
    }
  };

  return (
    <div className={`flex h-screen w-full bg-[#F8F9FB] dark:bg-slate-950 overflow-hidden font-sans text-gray-800 dark:text-gray-100 transition-colors duration-200`}>
      
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 w-full z-50 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 p-4 flex justify-between items-center transition-colors">
        <h1 className="font-bold text-lg dark:text-white">{dashboardName}</h1>
        <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 bg-gray-100 dark:bg-slate-800 dark:text-white rounded-md"
        >
            {isMobileMenuOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {/* Sidebar Container */}
      <div className={`
        fixed inset-0 z-40 transform transition-transform duration-300 lg:relative lg:translate-x-0 lg:z-0 lg:block lg:h-full lg:w-auto
        ${isMobileMenuOpen ? 'translate-x-0 bg-white dark:bg-slate-900 pt-16' : '-translate-x-full'}
      `}>
         <Sidebar 
            events={events}
            currentEvent={currentEvent} 
            nextEvent={nextEvent} 
            onAddEvent={handleOpenAdd}
            onStartFocus={() => setShowFocusMode(true)}
            dashboardName={dashboardName}
            setDashboardName={setDashboardName}
            isDarkMode={isDarkMode}
            toggleTheme={toggleTheme}
            is24HourFormat={is24HourFormat}
            toggleTimeFormat={toggleTimeFormat}
            goals={goals}
            onAddGoal={handleAddGoal}
            onToggleGoal={handleToggleGoal}
            onDeleteGoal={handleDeleteGoal}
            isSoundEnabled={isSoundEnabled}
            toggleSound={toggleSound}
         />
      </div>

      {/* Main Calendar Area */}
      <main className="flex-1 flex flex-col h-full w-full lg:pt-0 pt-16 relative">
        {events.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 rounded-2xl shadow-xl text-center border border-gray-100 dark:border-slate-800 max-w-sm mx-4 transition-colors">
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Clock size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Your schedule is empty</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Click the "Add Event" button in the sidebar to start building your custom timetable.</p>
                </div>
            </div>
        )}

        <Calendar 
            events={events}
            onCurrentEventChange={setCurrentEvent} 
            onNextEventChange={setNextEvent}
            onEventClick={handleOpenEdit}
            is24HourFormat={is24HourFormat}
        />
        
        {/* Mobile Overlay Background */}
        {isMobileMenuOpen && (
            <div 
                className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                onClick={() => setIsMobileMenuOpen(false)}
            ></div>
        )}
      </main>

      {/* Add/Edit Event Modal */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-800/50">
                    <h3 className="font-bold text-gray-900 dark:text-white">{editingId ? 'Edit Event' : 'Add New Event'}</h3>
                    <button onClick={() => setShowEventModal(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <X size={20} />
                    </button>
                </div>
                <form onSubmit={handleSaveEvent} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Event Title</label>
                        <input 
                            required
                            type="text" 
                            className="w-full p-3 bg-gray-50 dark:bg-slate-800 dark:text-white border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            placeholder="e.g. Mathematics"
                            value={formData.title}
                            onChange={e => setFormData({...formData, title: e.target.value})}
                        />
                    </div>
                    
                    {/* Recurring Day Selection */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                             {editingId ? 'Day' : 'Recurring Days'}
                        </label>
                        <div className="flex justify-between gap-1">
                            {DAYS.map(day => {
                                const isSelected = formData.days.includes(day.key);
                                return (
                                    <button
                                        key={day.key}
                                        type="button"
                                        onClick={() => toggleDaySelection(day.key)}
                                        className={`
                                            flex-1 py-2 rounded-lg text-xs font-bold transition-all
                                            ${isSelected 
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30' 
                                                : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'}
                                        `}
                                    >
                                        {day.label.slice(0, 1)}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Category</label>
                            <select 
                                className="w-full p-3 bg-gray-50 dark:bg-slate-800 dark:text-white border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                                value={formData.category}
                                onChange={e => setFormData({...formData, category: e.target.value as any})}
                            >
                                <option value="science">Science</option>
                                <option value="math">Math</option>
                                <option value="language">Language</option>
                                <option value="tuition">Tuition</option>
                                <option value="break">Break</option>
                                <option value="lifestyle">Lifestyle</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Start Time</label>
                            <input 
                                type="time" 
                                required
                                className="w-full p-3 bg-gray-50 dark:bg-slate-800 dark:text-white border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                                value={formData.startTime}
                                onChange={e => setFormData({...formData, startTime: e.target.value})}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">End Time</label>
                            <input 
                                type="time" 
                                required
                                className="w-full p-3 bg-gray-50 dark:bg-slate-800 dark:text-white border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                                value={formData.endTime}
                                onChange={e => setFormData({...formData, endTime: e.target.value})}
                            />
                        </div>
                    </div>

                    {/* Reminder Field */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Reminder</label>
                        <div className="relative">
                            <select 
                                className="w-full p-3 pl-10 bg-gray-50 dark:bg-slate-800 dark:text-white border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors appearance-none"
                                value={formData.reminderMinutes}
                                onChange={e => setFormData({...formData, reminderMinutes: Number(e.target.value)})}
                            >
                                <option value={0}>No Reminder</option>
                                <option value={5}>5 minutes before</option>
                                <option value={15}>15 minutes before</option>
                                <option value={30}>30 minutes before</option>
                                <option value={60}>1 hour before</option>
                            </select>
                            <Bell size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                        {editingId && (
                            <button 
                                type="button" 
                                onClick={handleDeleteEvent}
                                className="flex-none p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                                title="Delete Event"
                            >
                                <Trash2 size={20} />
                            </button>
                        )}
                        <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl">
                            {editingId ? 'Save Changes' : 'Create Event'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Pomodoro Focus Mode Overlay */}
      {showFocusMode && (
         <PomodoroTimer onClose={() => setShowFocusMode(false)} playSound={playNotification} />
      )}

    </div>
  );
}

// Robust Pomodoro Timer Component
const PomodoroTimer = ({ onClose, playSound }: { onClose: () => void, playSound: () => void }) => {
    const [mode, setMode] = useState<'work' | 'break'>('work');
    const [workTime, setWorkTime] = useState(25);
    const [breakTime, setBreakTime] = useState(5);
    const [timeLeft, setTimeLeft] = useState(workTime * 60);
    const [isActive, setIsActive] = useState(false);
    const [showSettings, setShowSettings] = useState(false);

    const totalTime = mode === 'work' ? workTime * 60 : breakTime * 60;
    const progress = ((totalTime - timeLeft) / totalTime) * 100;

    // Reset timer when mode or settings change
    useEffect(() => {
        setTimeLeft(mode === 'work' ? workTime * 60 : breakTime * 60);
        setIsActive(false);
    }, [mode, workTime, breakTime]);

    useEffect(() => {
        let interval: any = null;
        if (isActive && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft(s => s - 1);
            }, 1000);
        } else if (timeLeft === 0) {
            setIsActive(false);
            playSound(); // Play sound on complete
        }
        return () => clearInterval(interval);
    }, [isActive, timeLeft, playSound]);

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const toggleMode = () => {
        setMode(prev => prev === 'work' ? 'break' : 'work');
    };

    // Calculate circumference for circle progress
    const radius = 120;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="fixed inset-0 z-[100] bg-[#0F172A] dark:bg-black text-white flex flex-col items-center justify-center animate-in fade-in duration-300">
            <button 
                onClick={onClose}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/10 transition-colors z-20"
            >
                <X size={24} />
            </button>

            {!showSettings ? (
                <>
                    {/* Mode Toggles */}
                    <div className="flex bg-white/10 p-1 rounded-full mb-8 backdrop-blur-md">
                        <button 
                            onClick={() => setMode('work')}
                            className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${mode === 'work' ? 'bg-blue-500 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                        >
                            Focus
                        </button>
                        <button 
                            onClick={() => setMode('break')}
                            className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${mode === 'break' ? 'bg-green-500 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                        >
                            Break
                        </button>
                    </div>

                    {/* Timer Circle */}
                    <div className="relative mb-12">
                         {/* SVG Progress Ring */}
                         <svg className="transform -rotate-90 w-80 h-80">
                            <circle
                                cx="160"
                                cy="160"
                                r={radius}
                                stroke="currentColor"
                                strokeWidth="8"
                                fill="transparent"
                                className="text-gray-800"
                            />
                            <circle
                                cx="160"
                                cy="160"
                                r={radius}
                                stroke="currentColor"
                                strokeWidth="8"
                                fill="transparent"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                strokeLinecap="round"
                                className={`transition-all duration-1000 ${mode === 'work' ? 'text-blue-500' : 'text-green-500'}`}
                            />
                        </svg>
                        
                        {/* Time Display centered */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                             <div className={`text-6xl font-mono font-bold tracking-tighter tabular-nums ${mode === 'work' ? 'text-blue-400' : 'text-green-400'}`}>
                                {formatTime(timeLeft)}
                             </div>
                             <div className="text-sm uppercase tracking-widest font-semibold text-gray-500 mt-2">
                                {isActive ? (mode === 'work' ? 'Working...' : 'Relaxing...') : 'Paused'}
                             </div>
                        </div>
                    </div>
                    
                    {/* Controls */}
                    <div className="flex items-center gap-6 justify-center">
                        <button 
                            onClick={() => setShowSettings(true)}
                            className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all text-gray-300"
                            title="Settings"
                        >
                            <Settings size={22} />
                        </button>

                        <button 
                            onClick={() => setIsActive(!isActive)}
                            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-xl hover:scale-105 ${
                                isActive 
                                    ? 'bg-amber-500 hover:bg-amber-600' 
                                    : (mode === 'work' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700')
                            }`}
                        >
                            {isActive ? <Pause size={36} fill="currentColor" /> : <Play size={36} fill="currentColor" className="ml-2" />}
                        </button>
                        
                        <button 
                            onClick={() => { setIsActive(false); setTimeLeft(mode === 'work' ? workTime * 60 : breakTime * 60); }}
                            className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all text-gray-300"
                            title="Reset"
                        >
                            <RotateCcw size={22} />
                        </button>
                    </div>
                </>
            ) : (
                // Settings View
                <div className="bg-white/5 p-8 rounded-3xl w-full max-w-sm backdrop-blur-md animate-in zoom-in-95 duration-200">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <Settings size={20} className="text-blue-400" /> Timer Settings
                    </h3>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="flex justify-between text-sm text-gray-400 mb-2 font-semibold uppercase tracking-wider">
                                <span className="flex items-center gap-2"><Brain size={16} /> Work Duration</span>
                                <span className="text-white">{workTime} min</span>
                            </label>
                            <input 
                                type="range" 
                                min="1" max="90" 
                                value={workTime} 
                                onChange={(e) => setWorkTime(Number(e.target.value))}
                                className="w-full accent-blue-500 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>

                        <div>
                            <label className="flex justify-between text-sm text-gray-400 mb-2 font-semibold uppercase tracking-wider">
                                <span className="flex items-center gap-2"><Coffee size={16} /> Break Duration</span>
                                <span className="text-white">{breakTime} min</span>
                            </label>
                            <input 
                                type="range" 
                                min="1" max="30" 
                                value={breakTime} 
                                onChange={(e) => setBreakTime(Number(e.target.value))}
                                className="w-full accent-green-500 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                    </div>

                    <button 
                        onClick={() => setShowSettings(false)}
                        className="w-full mt-8 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-colors"
                    >
                        Save & Back
                    </button>
                </div>
            )}
        </div>
    );
};

export default App;