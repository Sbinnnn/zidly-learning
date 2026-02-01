import React, { useState } from 'react';
import { StudySession, Summary, UserProfile } from '../types';
import { Plus, Search, Book, Clock, Library, BarChart3, Settings } from 'lucide-react';

interface SidebarProps {
  sessions: StudySession[];
  activeSessionId: string | null;
  summaries: Summary[];
  userProfile: UserProfile | null;
  isProcessing: boolean;
  onSelectSession: (id: string) => void;
  onSelectSummary: (summary: Summary) => void;
  onNewSession: () => void;
  onShowDashboard: () => void;
  onOpenSettings: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  sessions, 
  activeSessionId, 
  summaries, 
  userProfile,
  isProcessing,
  onSelectSession, 
  onSelectSummary, 
  onNewSession, 
  onShowDashboard,
  onOpenSettings
}) => {
  const [search, setSearch] = useState('');

  const filteredSessions = sessions.filter(s => s.title.toLowerCase().includes(search.toLowerCase()));

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <div className="w-72 bg-white border-r border-slate-200 flex flex-col h-full">
      
      {/* Branding and Loading Indicator */}
      <div className="p-6 pb-2 flex items-center gap-3">
         <div className="relative w-8 h-8 flex items-center justify-center">
            <svg 
              viewBox="0 0 24 24" 
              width="28" 
              height="28" 
              stroke="currentColor" 
              strokeWidth="2" 
              fill="none" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="text-indigo-600"
            >
              {/* Static Book Cover */}
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              
              {/* Animated Pages (Only visible when processing) */}
              {isProcessing && (
                <>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" className="animate-page-flip" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" className="animate-page-flip animate-page-flip-delay-1" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" className="animate-page-flip animate-page-flip-delay-2" />
                </>
              )}
            </svg>
         </div>
         <span className="font-black text-xl tracking-tight text-slate-900">ZidLy</span>
      </div>

      <div className="p-6 pt-4 space-y-3">
        <button 
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
        >
          <Plus size={18} />
          New Study Session
        </button>
        <button 
          onClick={onShowDashboard}
          className="w-full flex items-center justify-center gap-2 bg-slate-50 text-slate-700 border border-slate-200 py-3 rounded-xl font-bold text-sm hover:bg-white hover:border-indigo-200 transition-all"
        >
          <BarChart3 size={18} className="text-indigo-600" />
          My Progress
        </button>
      </div>

      <div className="px-6 mb-4">
        <div className="relative group">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500" />
          <input 
            type="text" 
            placeholder="Search sessions..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-6">
        <section>
          <h3 className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
            <Clock size={12} />
            Recent Sessions
          </h3>
          <div className="space-y-1">
            {filteredSessions.map(session => (
              <button
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex flex-col gap-1 transition-all ${
                  activeSessionId === session.id ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold truncate ${activeSessionId === session.id ? 'text-indigo-700' : 'text-slate-700'}`}>
                    {session.title}
                  </span>
                  <div className={`w-1.5 h-1.5 rounded-full ${session.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                </div>
                <span className="text-[10px] text-slate-400 font-medium">
                  {new Date(session.date).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
            <Library size={12} />
            Summaries Library
          </h3>
          <div className="space-y-1">
            {summaries.map(summary => (
              <button
                key={summary.id}
                onClick={() => onSelectSummary(summary)}
                className="w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
                  <Book size={14} />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-700 truncate">{summary.sessionTitle}</span>
                  <span className="block text-[10px] text-slate-400 uppercase font-black tracking-tighter">Level {summary.level} Summary</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
      
      {userProfile && (
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between group">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-[10px] shrink-0">
              {getInitials(userProfile.fullName)}
            </div>
            <div className="flex-1 min-w-0">
              <span className="block text-xs font-bold text-slate-900 truncate">{userProfile.fullName}</span>
              <span className="block text-[9px] text-slate-500 uppercase font-black tracking-widest truncate">
                {userProfile.role || 'Student'} • {userProfile.university}
              </span>
            </div>
          </div>
          <button 
            onClick={onOpenSettings}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all opacity-0 group-hover:opacity-100"
            title="Settings"
          >
            <Settings size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Sidebar;