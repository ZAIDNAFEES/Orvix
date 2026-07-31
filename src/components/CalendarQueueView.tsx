import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Plus, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  ListOrdered, 
  ToggleLeft, 
  ToggleRight
} from 'lucide-react';

export const CalendarQueueView: React.FC = () => {
  const { posts, queueSlots, addQueueSlot, toggleQueueSlot, deleteQueueSlot, deletePost, setEditingPost, setActiveView } = useApp();

  const [activeTab, setActiveTab] = useState<'calendar' | 'queue' | 'drafts'>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());

  // New slot form
  const [newSlotTime, setNewSlotTime] = useState('09:00');
  const [newSlotDay, setNewSlotDay] = useState<number>(1);

  const daysOfWeekNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Filter posts by date
  const getPostsForDay = (dayNumber: number) => {
    return posts.filter((p) => {
      if (!p.scheduledAt) return false;
      const d = new Date(p.scheduledAt);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === dayNumber;
    });
  };

  const drafts = posts.filter((p) => p.status === 'draft');

  return (
    <div className="space-y-6 pb-16">
      
      {/* Top Navigation Subtabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Schedule</h1>
          <p className="text-xs text-slate-400 mt-1">
            View your upcoming posts, queue times, and drafts in one simple view.
          </p>
        </div>

        <div className="flex bg-white/5 p-1.5 rounded-full border border-white/5">
          <button
            onClick={() => setActiveTab('calendar')}
            className={`flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'calendar'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="w-4 h-4" /> Calendar
          </button>
          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'queue'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ListOrdered className="w-4 h-4" /> Queue Slots ({queueSlots.length})
          </button>
          <button
            onClick={() => setActiveTab('drafts')}
            className={`flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'drafts'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" /> Drafts ({drafts.length})
          </button>
        </div>
      </div>

      {/* TAB 1: CALENDAR VIEW */}
      {activeTab === 'calendar' && (
        <div className="space-y-6">
          
          {/* Month Header Controller */}
          <div className="flex items-center justify-between p-5 rounded-3xl bg-[#141416] border border-white/5 shadow-md">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-white">
                {monthNames[month]} {year}
              </h2>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {posts.filter(p => p.status === 'scheduled').length} Scheduled
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevMonth}
                className="p-2 rounded-full border border-white/10 hover:bg-white/5 text-slate-300 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentDate(new Date())}
                className="px-4 py-1.5 rounded-full border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Today
              </button>
              <button
                onClick={handleNextMonth}
                className="p-2 rounded-full border border-white/10 hover:bg-white/5 text-slate-300 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="bg-[#141416] rounded-3xl border border-white/5 shadow-md overflow-hidden">
            
            {/* Days of Week Header */}
            <div className="grid grid-cols-7 border-b border-white/5 bg-white/5">
              {daysOfWeekNames.map((d) => (
                <div key={d} className="p-3 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
                  {d}
                </div>
              ))}
            </div>

            {/* Days Cells */}
            <div className="grid grid-cols-7 divide-x divide-y divide-white/5">
              
              {/* Empty padding cells before 1st of month */}
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[110px] p-2 bg-black/20" />
              ))}

              {/* Month Days */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const dayPosts = getPostsForDay(dayNum);
                const isToday = 
                  new Date().getDate() === dayNum && 
                  new Date().getMonth() === month && 
                  new Date().getFullYear() === year;

                return (
                  <div
                    key={dayNum}
                    className={`min-h-[120px] p-2 transition-colors hover:bg-white/5 group ${
                      isToday ? 'bg-indigo-500/10' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        isToday ? 'bg-indigo-600 text-white' : 'text-slate-300'
                      }`}>
                        {dayNum}
                      </span>
                      <button
                        onClick={() => {
                          const targetDate = new Date(year, month, dayNum, 10, 0);
                          setEditingPost({
                            id: '',
                            userId: '',
                            content: '',
                            mediaUrls: [],
                            status: 'scheduled',
                            scheduledAt: targetDate.toISOString(),
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                          });
                          setActiveView('composer');
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-400 transition-opacity"
                        title="Add post for this date"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Day Scheduled Posts */}
                    <div className="space-y-1.5">
                      {dayPosts.map((post) => (
                        <div
                          key={post.id}
                          onClick={() => {
                            setEditingPost(post);
                            setActiveView('composer');
                          }}
                          className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 cursor-pointer hover:border-indigo-400 transition-all text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px] text-indigo-300 font-bold">
                            <span>{new Date(post.scheduledAt || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-slate-200 line-clamp-1 mt-1 font-medium">
                            {post.content}
                          </p>
                        </div>
                      ))}
                    </div>

                  </div>
                );
              })}

            </div>

          </div>
        </div>
      )}

      {/* TAB 2: QUEUE SLOTS MANAGER */}
      {activeTab === 'queue' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Automated Recurring Time Slots</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Posts added to your automated queue will automatically populate these optimum posting windows.
              </p>
            </div>

            {/* Add Slot Control */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <select
                value={newSlotDay}
                onChange={(e) => setNewSlotDay(Number(e.target.value))}
                className="px-3.5 py-2.5 text-xs rounded-full border border-white/10 bg-white/5 text-white focus:outline-none"
              >
                {daysOfWeekNames.map((day, idx) => (
                  <option key={day} value={idx} className="bg-[#141416] text-white">{day}</option>
                ))}
              </select>

              <input
                type="time"
                value={newSlotTime}
                onChange={(e) => setNewSlotTime(e.target.value)}
                className="px-3.5 py-2 text-xs rounded-full border border-white/10 bg-white/5 text-white focus:outline-none"
              />

              <button
                onClick={() => addQueueSlot(newSlotDay, newSlotTime)}
                className="px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-colors flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-4 h-4" /> Add Time Slot
              </button>
            </div>
          </div>

          {/* Queue Slots List by Day */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {daysOfWeekNames.map((dayName, dayIdx) => {
              const daySlots = queueSlots.filter((qs) => qs.dayOfWeek === dayIdx);
              return (
                <div key={dayName} className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-white/5 pb-2">
                    {dayName} ({daySlots.length} slots)
                  </h3>

                  {daySlots.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-2">No active queue slots</p>
                  ) : (
                    <div className="space-y-2">
                      {daySlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-indigo-400" />
                            <span className="font-bold text-white">{slot.time}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => toggleQueueSlot(slot.id)}
                              className="text-slate-400 hover:text-indigo-400"
                            >
                              {slot.isEnabled ? <ToggleRight className="w-5 h-5 text-indigo-400" /> : <ToggleLeft className="w-5 h-5 text-slate-500" />}
                            </button>
                            <button
                              onClick={() => deleteQueueSlot(slot.id)}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: DRAFTS LIBRARY */}
      {activeTab === 'drafts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Saved Drafts Library</h2>
            <button
              onClick={() => {
                setEditingPost(null);
                setActiveView('composer');
              }}
              className="px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-colors flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" /> New Draft
            </button>
          </div>

          {drafts.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-[#141416] border border-white/5 space-y-2">
              <FileText className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">No saved drafts in your library.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {drafts.map((draft) => (
                <div key={draft.id} className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-3">
                  <p className="text-xs font-medium text-slate-200 line-clamp-3">
                    {draft.content}
                  </p>
                  <div className="flex items-center justify-between pt-3 border-t border-white/5">
                    <span className="text-[10px] text-slate-400">Created {new Date(draft.createdAt).toLocaleDateString()}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => deletePost(draft.id)}
                        className="px-3.5 py-1.5 rounded-full border border-rose-500/20 text-rose-400 text-xs font-semibold hover:bg-rose-500/10"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => {
                          setEditingPost(draft);
                          setActiveView('composer');
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-md"
                      >
                        Edit in Composer
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
