
import React, { useState, useEffect } from 'react';
import { StudySession } from '../types';
import { Volume2, VolumeX, BarChart3, Info, Mic, MicOff, Loader2, Brain, CheckSquare, Eraser, Bot } from 'lucide-react';

interface HeaderProps {
  session: StudySession | null;
  isAudioEnabled: boolean;
  onToggleAudio: () => void;
  onVoiceInput: (text: string) => void;
  isRecording?: boolean;
  onGenerateFlashcards: () => void;
  onGenerateQuiz: () => void;
  onClearMessages?: () => void;
  
  // Coach Props
  isCoachActive?: boolean;
  onToggleCoach?: () => void;
  coachStatus?: string;
}

const Header: React.FC<HeaderProps> = ({ 
  session, 
  isAudioEnabled, 
  onToggleAudio, 
  onVoiceInput, 
  isRecording: parentIsRecording, 
  onGenerateFlashcards, 
  onGenerateQuiz, 
  onClearMessages,
  isCoachActive,
  onToggleCoach,
  coachStatus
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        onVoiceInput(transcript);
        setIsRecording(false);
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      setRecognition(rec);
    }
  }, [onVoiceInput]);

  const toggleRecording = () => {
    if (isRecording) {
      recognition?.stop();
    } else {
      setIsRecording(true);
      recognition?.start();
    }
  };

  if (!session) return (
    <header className="h-16 border-b border-slate-200 bg-white flex items-center px-8">
      <h1 className="text-sm font-black uppercase tracking-[0.3em] text-slate-400">Dashboard</h1>
    </header>
  );

  return (
    <header className="h-20 border-b border-slate-200 bg-white flex items-center justify-between px-8 shrink-0">
      <div className="flex items-center gap-6">
        <div>
          <h1 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-3">
            {session.title}
            {session.status === 'completed' && (
              <span className="bg-emerald-100 text-emerald-700 text-[9px] uppercase font-black tracking-widest px-2 py-0.5 rounded-full">Understood</span>
            )}
          </h1>
          <div className="flex items-center gap-4 mt-1">
            <div className="flex items-center gap-1.5 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
              <BarChart3 size={12} />
              Load Factor: Level {session.currentLevel}
            </div>
            <div className="w-1 h-1 bg-slate-200 rounded-full" />
            <div className="text-[10px] text-slate-400 font-medium italic">
              Baseline: Level {session.baselineLevel}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
         {onToggleCoach && (
            <button
               onClick={onToggleCoach}
               className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                 isCoachActive 
                   ? 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700' 
                   : 'bg-white border-slate-200 text-slate-500 hover:text-fuchsia-600 hover:border-fuchsia-100'
               }`}
            >
               <Bot size={16} />
               <span>AI Coach</span>
               {isCoachActive && (
                  <div className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-fuchsia-500"></span>
                  </div>
               )}
               {isCoachActive && coachStatus && (
                  <span className="text-[9px] font-normal opacity-70 ml-1">{coachStatus}</span>
               )}
            </button>
         )}

         <div className="w-px h-6 bg-slate-200 mx-1"></div>

         <div className="flex items-center bg-slate-100 rounded-xl p-1 mr-2">
            <button 
              onClick={onGenerateFlashcards}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white hover:shadow-sm transition-all"
            >
              <Brain size={14} className="text-indigo-500" />
              Cards
            </button>
            <div className="w-px h-4 bg-slate-300 mx-1"></div>
            <button 
              onClick={onGenerateQuiz}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white hover:shadow-sm transition-all"
            >
              <CheckSquare size={14} className="text-emerald-500" />
              Quiz
            </button>
         </div>

         {onClearMessages && (
             <button
               onClick={onClearMessages}
               className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all border border-transparent hover:border-red-100"
               title="Clear Chat Explanations"
             >
                <Eraser size={14} />
             </button>
         )}

         <div className="w-px h-6 bg-slate-200 mx-1"></div>

        <button 
          onClick={toggleRecording}
          disabled={parentIsRecording}
          className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
            isRecording 
              ? 'bg-red-50 border-red-200 text-red-600 animate-pulse' 
              : 'bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-100'
          }`}
        >
          {isRecording ? <Mic size={14} className="animate-bounce" /> : <Mic size={14} />}
          {isRecording ? 'Listening...' : 'Input'}
          {parentIsRecording && <Loader2 size={12} className="animate-spin absolute -top-1 -right-1 bg-white rounded-full text-indigo-600 shadow-sm" />}
        </button>

        <button 
          onClick={onToggleAudio}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
            isAudioEnabled 
              ? 'bg-indigo-50 border-indigo-100 text-indigo-600' 
              : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
          }`}
        >
          {isAudioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          {isAudioEnabled ? 'On' : 'Off'}
        </button>
      </div>
    </header>
  );
};

export default Header;
