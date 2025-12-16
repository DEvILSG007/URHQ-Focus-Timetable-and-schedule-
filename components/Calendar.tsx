import React, { useEffect, useState, useRef } from 'react';
import { DAYS } from '../constants';
import { ScheduleEvent, DayOfWeek } from '../types';
import { Bell } from 'lucide-react';

interface CalendarProps {
  events: ScheduleEvent[];
  onCurrentEventChange: (event: ScheduleEvent | null) => void;
  onNextEventChange: (event: ScheduleEvent | null) => void;
  onEventClick: (event: ScheduleEvent) => void;
  is24HourFormat: boolean;
}

const Calendar: React.FC<CalendarProps> = ({ 
    events, 
    onCurrentEventChange, 
    onNextEventChange, 
    onEventClick,
    is24HourFormat 
}) => {
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Constants for rendering - Full 24 Hours
  const START_HOUR = 0; 
  const END_HOUR = 24; 
  const TOTAL_HOURS = END_HOUR - START_HOUR;
  const PIXELS_PER_HOUR = 80; 

  // Style mappings for categories (More vibrant for visual differentiation)
  const getCategoryStyles = (category: string) => {
    switch(category) {
      case 'science': return 'bg-blue-100 text-blue-800 border-l-4 border-blue-500 hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-100 dark:border-blue-400';
      case 'math': return 'bg-cyan-100 text-cyan-800 border-l-4 border-cyan-500 hover:bg-cyan-200 dark:bg-cyan-900/40 dark:text-cyan-100 dark:border-cyan-400';
      case 'language': return 'bg-purple-100 text-purple-800 border-l-4 border-purple-500 hover:bg-purple-200 dark:bg-purple-900/40 dark:text-purple-100 dark:border-purple-400';
      case 'tuition': return 'bg-violet-100 text-violet-800 border-l-4 border-violet-500 hover:bg-violet-200 dark:bg-violet-900/40 dark:text-violet-100 dark:border-violet-400';
      case 'break': return 'bg-rose-100 text-rose-800 border-l-4 border-rose-500 hover:bg-rose-200 dark:bg-rose-900/40 dark:text-rose-100 dark:border-rose-400';
      case 'lifestyle': return 'bg-amber-100 text-amber-800 border-l-4 border-amber-500 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-400';
      default: return 'bg-gray-100 text-gray-800 border-l-4 border-gray-500 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-500';
    }
  };

  // Convert "HH:mm" to minutes from midnight
  const getMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  // Position calculations
  const getTopPosition = (timeStr: string) => {
    const minutesFromStart = getMinutes(timeStr);
    return (minutesFromStart / 60) * PIXELS_PER_HOUR;
  };

  const getHeight = (startStr: string, endStr: string) => {
    const durationMinutes = getMinutes(endStr) - getMinutes(startStr);
    return Math.max((durationMinutes / 60) * PIXELS_PER_HOUR, 24); // Minimum height ensures readability
  };

  // Update real time line
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      setCurrentTimeMinutes(mins);

      // Find current and next event
      const daysMap: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
      const currentDayKey = daysMap[now.getDay()];

      const todayEvents = events.filter(e => e.day === currentDayKey);
      
      const currentEvent = todayEvents.find(e => {
        const start = getMinutes(e.startTime);
        const end = getMinutes(e.endTime);
        return mins >= start && mins < end;
      });

      const nextEvent = todayEvents
        .filter(e => getMinutes(e.startTime) > mins)
        .sort((a, b) => getMinutes(a.startTime) - getMinutes(b.startTime))[0];

      onCurrentEventChange(currentEvent || null);
      onNextEventChange(nextEvent || null);
    };

    updateTime();
    const interval = setInterval(updateTime, 60000); // Every minute
    
    return () => clearInterval(interval);
  }, [events, onCurrentEventChange, onNextEventChange]);

  const currentLineTop = (currentTimeMinutes / 60) * PIXELS_PER_HOUR;
  const isTimeVisible = currentTimeMinutes >= 0 && currentTimeMinutes <= 24 * 60;

  // Scroll to 8 AM (approx start of day) on mount
  useEffect(() => {
    if (containerRef.current) {
        containerRef.current.scrollTop = 7.5 * PIXELS_PER_HOUR;
    }
  }, []);

  return (
    <div className="flex-1 bg-white dark:bg-slate-900 h-full overflow-hidden flex flex-col relative transition-colors duration-200">
      {/* Calendar Header */}
      <div className="flex border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 z-20 sticky top-0 shadow-sm transition-colors duration-200">
        <div className="w-16 flex-shrink-0 border-r border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50"></div> {/* Time axis header spacer */}
        <div className="flex-1 grid grid-cols-7 divide-x divide-gray-100 dark:divide-slate-800 min-w-[800px] lg:min-w-0">
          {DAYS.map((day) => (
            <div key={day.key} className="py-4 text-center group hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <div className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">{day.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Calendar Grid */}
      <div ref={containerRef} className="flex-1 overflow-y-auto overflow-x-auto relative custom-scrollbar">
        <div className="flex min-w-[800px] lg:min-w-0 relative" style={{ height: TOTAL_HOURS * PIXELS_PER_HOUR }}>
          
          {/* Time Axis */}
          <div className="w-16 flex-shrink-0 border-r border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 sticky left-0 z-10 flex flex-col items-center select-none transition-colors duration-200">
            {Array.from({ length: TOTAL_HOURS + 1 }).map((_, i) => {
              const hour = i;
              if (hour === 24) return null; 
              
              let displayHour = "";
              let ampm = "";

              if (is24HourFormat) {
                displayHour = `${hour.toString().padStart(2, '0')}:00`;
              } else {
                const h12 = hour > 12 ? hour - 12 : (hour === 0 || hour === 24 ? 12 : hour);
                displayHour = `${h12}:00`;
                ampm = hour >= 12 && hour < 24 ? 'PM' : 'AM';
              }

              return (
                <div key={i} className="absolute w-full text-right pr-2 text-xs text-gray-400 dark:text-gray-500 font-medium" style={{ top: i * PIXELS_PER_HOUR, transform: 'translateY(-50%)' }}>
                  {displayHour} <span className="text-[10px] text-gray-300 dark:text-gray-600">{ampm}</span>
                </div>
              );
            })}
          </div>

          {/* Grid Columns */}
          <div className="flex-1 grid grid-cols-7 divide-x divide-gray-100 dark:divide-slate-800 relative transition-colors duration-200">
             {/* Background Grid Lines (Horizontal) */}
             <div className="absolute inset-0 z-0 pointer-events-none">
                {Array.from({ length: TOTAL_HOURS + 1 }).map((_, i) => (
                  <div key={i} className="w-full border-t border-gray-50 dark:border-slate-800/50 border-dashed" style={{ height: PIXELS_PER_HOUR }}></div>
                ))}
             </div>

             {/* Current Time Line */}
             {isTimeVisible && (
                <div 
                    className="absolute w-full border-t-2 border-red-500 z-30 pointer-events-none flex items-center"
                    style={{ top: currentLineTop }}
                >
                    <div className="absolute -left-1 w-2.5 h-2.5 bg-red-600 rounded-full shadow-sm"></div>
                </div>
             )}

            {/* Events */}
            {DAYS.map((day) => (
              <div key={day.key} className="relative h-full group">
                {events.filter(e => e.day === day.key).map((event) => (
                  <div
                    key={event.id}
                    className={`absolute inset-x-1 rounded-lg p-2 text-xs font-semibold shadow-sm transition-all hover:scale-[1.02] hover:shadow-md hover:z-20 cursor-pointer flex flex-col justify-center gap-0.5 overflow-hidden ${getCategoryStyles(event.category)} ${event.completed ? 'opacity-70 saturate-50' : ''}`}
                    style={{
                      top: getTopPosition(event.startTime),
                      height: getHeight(event.startTime, event.endTime) - 2 
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventClick(event);
                    }}
                    onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onEventClick(event);
                    }}
                  >
                    <div className="flex justify-between items-start pointer-events-none">
                        <span className={`truncate ${event.completed ? 'line-through decoration-2 opacity-90' : ''}`}>{event.title}</span>
                        <div className="flex gap-1 items-center">
                            {event.reminderMinutes && event.reminderMinutes > 0 && !event.completed && (
                                <Bell size={10} className="text-gray-600 dark:text-gray-300 fill-current" />
                            )}
                            {event.completed && (
                                <div className="bg-black/10 dark:bg-white/20 p-0.5 rounded-full">
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                </div>
                            )}
                        </div>
                    </div>
                    {getHeight(event.startTime, event.endTime) > 35 && (
                         <div className="opacity-75 text-[10px] font-normal truncate pointer-events-none">{event.startTime} - {event.endTime}</div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;