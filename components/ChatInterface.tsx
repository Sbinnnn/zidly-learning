
import React from 'react';
import { Message } from '../types';
import ReactMarkdown from 'https://esm.sh/react-markdown';
import { User, Sparkles, BookCheck, Info, MessageCircleQuestion, HelpCircle } from 'lucide-react';

interface ChatInterfaceProps {
  messages: Message[];
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages }) => {
  return (
    <div className="space-y-12 pb-10">
      {messages.map((msg, i) => (
        <div 
          key={i} 
          className={`flex gap-6 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
        >
          <div className="flex-shrink-0 pt-1">
            {msg.role === 'assistant' ? (
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${
                msg.isSummary ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
              }`}>
                {msg.isSummary ? <BookCheck className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
              </div>
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                <User className="w-6 h-6" />
              </div>
            )}
          </div>
          
          <div className={`flex-1 space-y-4 max-w-3xl ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
            <div className={`inline-block rounded-3xl p-6 md:p-8 ${
              msg.role === 'user' 
                ? 'bg-slate-50 text-slate-600 border border-slate-200 italic font-medium' 
                : msg.isSummary 
                  ? 'bg-emerald-50 border-2 border-emerald-100 text-slate-800 shadow-xl shadow-emerald-100/20'
                  : 'bg-white border border-slate-100 text-slate-800 shadow-lg shadow-slate-100/50'
            }`}>
              {msg.isSummary && (
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-[2px] w-4 bg-emerald-500"></div>
                  <h4 className="text-emerald-700 font-black text-[10px] uppercase tracking-[0.2em]">Personalized Learning Summary</h4>
                </div>
              )}
              
              {!msg.isSummary && msg.explanation && (
                <div className="flex items-center gap-2 mb-4 opacity-40">
                  <Info className="w-3 h-3" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Cognitive Level {msg.explanation.level} Adaptation</span>
                </div>
              )}
              
              <div className="prose prose-slate max-w-none prose-p:leading-relaxed prose-headings:font-black prose-li:my-2 prose-strong:text-indigo-600">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>

              {msg.explanation?.visualDescription && (
                <div className="mt-8 p-6 bg-slate-50 rounded-2xl border-l-4 border-indigo-400 text-sm">
                  <p className="font-black text-slate-800 uppercase tracking-widest text-[10px] mb-3 flex items-center gap-2">
                    <Info className="w-3 h-3 text-indigo-500" />
                    Visual Component Meaning
                  </p>
                  <p className="text-slate-600 leading-relaxed italic">
                    {msg.explanation.visualDescription}
                  </p>
                </div>
              )}

              {msg.explanation?.prerequisites && msg.explanation.prerequisites.length > 0 && (
                <div className="mt-8 p-6 bg-amber-50 rounded-2xl border border-amber-100">
                  <p className="font-black text-amber-800 uppercase tracking-widest text-[10px] mb-4 flex items-center gap-2">
                    <HelpCircle className="w-3 h-3" />
                    Recommended Prerequisite Review
                  </p>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {msg.explanation.prerequisites.map((p, idx) => (
                      <li key={idx} className="flex items-center gap-2 bg-white p-3 rounded-xl border border-amber-200 text-xs text-amber-900 font-bold shadow-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-400"></div>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {msg.explanation?.humanInstructorQuestion && (
                <div className="mt-6 p-6 bg-indigo-50 rounded-2xl border border-indigo-100 relative group overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <MessageCircleQuestion className="w-20 h-20" />
                  </div>
                  <p className="font-black text-indigo-800 uppercase tracking-widest text-[10px] mb-3">Suggested Question for your Instructor</p>
                  <p className="text-indigo-900 font-medium text-sm leading-relaxed relative z-10">
                    "{msg.explanation.humanInstructorQuestion}"
                  </p>
                </div>
              )}
            </div>
            
            <div className={`flex items-center gap-2 px-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
               <span className="text-[10px] text-slate-300 uppercase font-black tracking-widest">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ChatInterface;
