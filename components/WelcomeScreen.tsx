
import React from 'react';
import { ArrowRight } from 'lucide-react';

interface WelcomeScreenProps {
  onStart: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 bg-slate-50 flex flex-col items-center justify-center p-6 z-[200]">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-700">
        <div className="w-24 h-24 bg-indigo-600 rounded-3xl mx-auto flex items-center justify-center shadow-xl shadow-indigo-200 mb-6 rotate-3 hover:rotate-6 transition-transform">
           <svg viewBox="0 0 24 24" width="48" height="48" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
           </svg>
        </div>
        
        <div className="space-y-4">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Welcome to ZidLy</h1>
          <p className="text-lg text-slate-500 font-medium">Let's get to learning.</p>
        </div>

        <div className="pt-4">
          <button 
            onClick={onStart}
            className="w-full py-4 bg-slate-900 text-white font-black text-sm uppercase tracking-widest rounded-2xl shadow-xl hover:bg-indigo-600 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-3"
          >
            Get Started <ArrowRight size={18} />
          </button>
        </div>
      </div>
      
      <div className="absolute bottom-8 text-[10px] font-black uppercase tracking-widest text-slate-300">
        Educational Accessibility AI
      </div>
    </div>
  );
};

export default WelcomeScreen;
