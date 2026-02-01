
import React from 'react';
import { StudySession, CognitiveLevel } from '../types';
import { BarChart3, AlertTriangle, TrendingUp, BookOpen, Clock } from 'lucide-react';

interface ProgressDashboardProps {
  sessions: StudySession[];
  onClose: () => void;
}

const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ sessions, onClose }) => {
  // Mock aggregations for demo purposes
  const totalSessions = sessions.length;
  const strugglePoints = sessions.reduce((acc, sess) => {
    // Count how many times user dropped to Level 0 or 1
    const lows = sess.messages.filter(m => m.explanation && m.explanation.level <= 1).length;
    return acc + lows;
  }, 0);
  
  const completedSessions = sessions.filter(s => s.status === 'completed').length;

  return (
    <div className="flex-1 bg-slate-50 p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Learning Insights</h1>
            <p className="text-slate-500 text-sm">Real-time analysis of cognitive load and engagement.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold">Close Dashboard</button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
             <div className="flex items-center gap-3 mb-4 text-indigo-600">
               <TrendingUp size={20} />
               <h3 className="font-black uppercase tracking-widest text-xs">Engagement Score</h3>
             </div>
             <p className="text-4xl font-black text-slate-900">85%</p>
             <p className="text-xs text-slate-400 mt-2">+12% vs last week</p>
          </div>
          
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
             <div className="flex items-center gap-3 mb-4 text-amber-500">
               <AlertTriangle size={20} />
               <h3 className="font-black uppercase tracking-widest text-xs">Struggle Points</h3>
             </div>
             <p className="text-4xl font-black text-slate-900">{strugglePoints}</p>
             <p className="text-xs text-slate-400 mt-2">Concepts requiring simplified explanation</p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
             <div className="flex items-center gap-3 mb-4 text-emerald-600">
               <BookOpen size={20} />
               <h3 className="font-black uppercase tracking-widest text-xs">Material Mastered</h3>
             </div>
             <p className="text-4xl font-black text-slate-900">{completedSessions}</p>
             <p className="text-xs text-slate-400 mt-2">Sessions completed fully</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-900 mb-6">Recent Activity</h3>
              <div className="space-y-4">
                {sessions.slice(0, 5).map(s => (
                  <div key={s.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">{s.title}</h4>
                      <span className="text-xs text-slate-500">{new Date(s.date).toLocaleDateString()}</span>
                    </div>
                    <div className="px-3 py-1 bg-white rounded-lg text-xs font-bold border border-slate-200">
                      Level {s.currentLevel}
                    </div>
                  </div>
                ))}
              </div>
           </div>

           <div className="bg-indigo-900 text-white p-8 rounded-3xl shadow-xl relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="font-bold mb-2">AI Instructor Insights</h3>
                <p className="text-indigo-200 text-sm mb-6">Based on your recent questions, here are recommended focus areas.</p>
                
                <div className="space-y-3">
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300 block mb-1">Focus Area 1</span>
                    <p className="font-medium text-sm">Abstract Concepts in Linear Algebra</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10">
                     <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300 block mb-1">Focus Area 2</span>
                    <p className="font-medium text-sm">Statistical Correlation vs Causation</p>
                  </div>
                </div>
              </div>
              
              <div className="absolute -right-10 -bottom-10 opacity-10">
                <BarChart3 size={300} />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default ProgressDashboard;
