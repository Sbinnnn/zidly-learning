
import React, { useState } from 'react';
import { Flashcard, QuizQuestion } from '../types';
import { ArrowLeft, ArrowRight, RotateCw, CheckCircle2, XCircle, Brain, Trophy } from 'lucide-react';

interface StudyToolsProps {
  type: 'flashcards' | 'quiz';
  flashcards?: Flashcard[];
  quiz?: QuizQuestion[];
  onClose: () => void;
}

const StudyTools: React.FC<StudyToolsProps> = ({ type, flashcards, quiz, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);

  if (type === 'flashcards' && flashcards) {
    const card = flashcards[currentIndex];
    
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
             <div className="flex items-center gap-2">
               <Brain className="text-indigo-600" size={20} />
               <h3 className="font-black text-slate-700 uppercase tracking-widest text-xs">Flashcards ({currentIndex + 1}/{flashcards.length})</h3>
             </div>
             <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold text-xs uppercase">Exit</button>
          </div>
          
          <div className="h-[300px] perspective-1000 relative m-8 cursor-pointer group" onClick={() => setIsFlipped(!isFlipped)}>
            <div className={`w-full h-full relative transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`} 
                 style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
              
              {/* Front */}
              <div className="absolute inset-0 backface-hidden bg-indigo-50 border-2 border-indigo-100 rounded-2xl flex items-center justify-center p-8 text-center shadow-lg group-hover:border-indigo-300 transition-colors">
                <p className="text-xl font-bold text-indigo-900">{card.front}</p>
                <div className="absolute bottom-4 text-[10px] uppercase font-black tracking-widest text-indigo-300">Tap to Flip</div>
              </div>
              
              {/* Back */}
              <div className="absolute inset-0 backface-hidden bg-white border-2 border-slate-200 rounded-2xl flex items-center justify-center p-8 text-center shadow-lg" 
                   style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                <p className="text-lg text-slate-700 leading-relaxed">{card.back}</p>
              </div>
            </div>
          </div>

          <div className="p-6 flex justify-between items-center bg-slate-50 border-t border-slate-100">
             <button 
               onClick={() => { setCurrentIndex(Math.max(0, currentIndex - 1)); setIsFlipped(false); }}
               disabled={currentIndex === 0}
               className="p-3 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50 disabled:hover:bg-white"
             >
               <ArrowLeft size={20} />
             </button>
             <button 
               onClick={() => setIsFlipped(!isFlipped)}
               className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-xs uppercase hover:bg-indigo-200"
             >
               <RotateCw size={14} /> Flip
             </button>
             <button 
               onClick={() => { setCurrentIndex(Math.min(flashcards.length - 1, currentIndex + 1)); setIsFlipped(false); }}
               disabled={currentIndex === flashcards.length - 1}
               className="p-3 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50 disabled:hover:bg-white"
             >
               <ArrowRight size={20} />
             </button>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'quiz' && quiz) {
    const question = quiz[currentIndex];

    const handleAnswer = (idx: number) => {
      if (showResult) return;
      setSelectedOption(idx);
      setShowResult(true);
      if (idx === question.correctIndex) setScore(score + 1);
    };

    const nextQuestion = () => {
      if (currentIndex < quiz.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedOption(null);
        setShowResult(false);
      } else {
        onClose(); // In a real app, show score screen
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
        <div className="w-full max-w-xl bg-white rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
           <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
             <div>
               <h3 className="font-black uppercase tracking-widest text-xs opacity-70">Adaptive Quiz</h3>
               <p className="font-bold text-lg">Question {currentIndex + 1} / {quiz.length}</p>
             </div>
             <div className="px-3 py-1 bg-white/10 rounded-lg text-xs font-bold">
               Score: {score}
             </div>
           </div>
           
           <div className="p-8">
             <h2 className="text-xl font-bold text-slate-900 mb-6">{question.question}</h2>
             
             <div className="space-y-3">
               {question.options.map((opt, idx) => (
                 <button
                   key={idx}
                   onClick={() => handleAnswer(idx)}
                   className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center justify-between ${
                     showResult 
                       ? idx === question.correctIndex 
                         ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                         : idx === selectedOption 
                           ? 'bg-red-50 border-red-500 text-red-800'
                           : 'bg-slate-50 border-slate-100 opacity-50'
                       : 'bg-white border-slate-200 hover:border-indigo-500 hover:shadow-md'
                   }`}
                 >
                   <span className="font-medium">{opt}</span>
                   {showResult && idx === question.correctIndex && <CheckCircle2 size={20} className="text-emerald-500" />}
                   {showResult && idx === selectedOption && idx !== question.correctIndex && <XCircle size={20} className="text-red-500" />}
                 </button>
               ))}
             </div>

             {showResult && (
               <div className="mt-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100 text-indigo-900 text-sm">
                 <p className="font-bold mb-1">Explanation:</p>
                 {question.explanation}
               </div>
             )}
           </div>

           <div className="p-6 border-t border-slate-100 flex justify-end">
             {showResult ? (
               <button 
                 onClick={nextQuestion}
                 className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-indigo-600 transition-colors"
               >
                 {currentIndex === quiz.length - 1 ? 'Finish Quiz' : 'Next Question'}
               </button>
             ) : (
               <button onClick={onClose} className="text-slate-400 font-bold text-sm hover:text-slate-600">Cancel</button>
             )}
           </div>
        </div>
      </div>
    );
  }

  return null;
};

export default StudyTools;
