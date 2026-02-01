
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message, CognitiveLevel, InlineExplanation, InlineTextExplanation, InlineTermDefinition, InlineGraphExplanation, AudioStatus } from '../types';
import { Sparkles, CheckCircle2, ChevronDown, Volume2, HelpCircle, Loader2, BookOpen, Quote, Info, ArrowRight, Play, Pause, Square, Headphones, Send, MessageCircleQuestion, Copy, Check, Trash2, Image as ImageIcon, Highlighter } from 'lucide-react';
import ReactMarkdown from 'https://esm.sh/react-markdown';
import { narrator } from '../services/audioService';
import { generateSegmentExplanation, generateTermDefinition, generateGraphExplanation } from '../services/geminiService';
import { Storage } from '../services/storage';

interface ChatThreadProps {
  messages: Message[];
  isProcessing: boolean;
  onLevelDown: () => void;
  onUnderstand: () => void;
  onVerificationSubmit?: (text: string) => void;
  isAudioEnabled: boolean;
  onDeleteMessage?: (id: string) => void;
  onSimplifyVisual?: (messageId: string, context: string) => void;
  onUpdateMessage?: (messageId: string, newContent: string) => void;
}

interface SelectionState {
  text: string;
  rect: DOMRect | null;
  messageId: string;
  isGraphElement?: boolean;
}

// Custom Component to handle Highlighted Text interaction
const HighlightedTerm = ({ children }: { children: React.ReactNode }) => {
  const [active, setActive] = useState(true);
  return (
    <strong 
      onDoubleClick={() => setActive(false)}
      className={`${active ? 'bg-yellow-200/60 text-indigo-900 px-1 rounded mx-0.5 cursor-pointer hover:bg-yellow-300/60 transition-colors' : ''} font-bold`}
      title={active ? "Double-click to remove highlight" : ""}
    >
      {children}
    </strong>
  );
};

const ChatThread: React.FC<ChatThreadProps> = ({ 
  messages, 
  isProcessing, 
  onLevelDown, 
  onUnderstand, 
  onVerificationSubmit,
  isAudioEnabled,
  onDeleteMessage,
  onSimplifyVisual,
  onUpdateMessage
}) => {
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [activeInlineProcessingId, setActiveInlineProcessingId] = useState<string | null>(null);
  const [menuIndex, setMenuIndex] = useState(0);
  const [audioState, setAudioState] = useState<{ id: string | null; status: AudioStatus }>({ id: null, status: AudioStatus.IDLE });
  const [verificationInput, setVerificationInput] = useState('');
  const [copiedQuestionId, setCopiedQuestionId] = useState<string | null>(null);
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  
  const menuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const verificationInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handleStatusChange = (status: AudioStatus) => {
      setAudioState(prev => ({ ...prev, status }));
    };
    narrator.addListener(handleStatusChange);
    return () => narrator.removeListener(handleStatusChange);
  }, []);

  // Auto-scroll to bottom when messages change or processing starts/stops
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isProcessing]);

  // Focus verification input when it appears
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.isVerificationPrompt && !isProcessing && verificationInputRef.current) {
       verificationInputRef.current.focus();
    }
  }, [messages, isProcessing]);

  const handleTextSelection = useCallback((messageId: string, isGraph: boolean = false) => {
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 2) {
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setSelection({
        text: sel.toString().trim(),
        rect,
        messageId,
        isGraphElement: isGraph
      });
      setMenuIndex(0);
    } else {
      setSelection(null);
    }
  }, []);

  const clearSelection = () => {
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  };

  const handleAudioControl = (id: string, text: string, skipConversion: boolean = false) => {
    if (audioState.id === id) {
      if (audioState.status === AudioStatus.PLAYING) {
        narrator.pause();
      } else if (audioState.status === AudioStatus.PAUSED) {
        narrator.resume();
      } else {
        setAudioState({ id, status: AudioStatus.LOADING });
        narrator.play(text, skipConversion);
      }
    } else {
      setAudioState({ id, status: AudioStatus.LOADING });
      narrator.play(text, skipConversion);
    }
  };

  const handleStopAudio = () => {
    narrator.stop();
    setAudioState({ id: null, status: AudioStatus.IDLE });
  };

  const handleVerificationSend = () => {
    if (verificationInput.trim() && onVerificationSubmit) {
      onVerificationSubmit(verificationInput);
      setVerificationInput('');
    }
  };

  const handleCopyQuestion = (id: string, subject: string, body: string) => {
    const text = `Subject: ${subject}\n\n${body}`;
    navigator.clipboard.writeText(text);
    setCopiedQuestionId(id);
    setTimeout(() => setCopiedQuestionId(null), 2000);
  };

  const handleInlineAction = async (actionType: 'simply' | 'meaning' | 'aloud' | 'highlight') => {
    if (!selection) return;
    const { text, messageId, isGraphElement } = selection;
    
    if (actionType === 'highlight') {
        if (onUpdateMessage) {
            // Find current message
            const currentMsg = messages.find(m => m.id === messageId);
            if (currentMsg) {
                // Simple string replacement for demo purposes. 
                // Checks if text is already bolded to avoid double wrapping (basic check)
                if (!currentMsg.content.includes(`**${text}**`)) {
                   const newContent = currentMsg.content.replace(text, `**${text}**`);
                   onUpdateMessage(messageId, newContent);
                }
            }
        }
        clearSelection();
        return;
    }

    if (actionType === 'aloud') {
      handleAudioControl(`sel-${Date.now()}`, text, text.length < 50);
      clearSelection();
      return;
    }

    setActiveInlineProcessingId(messageId);
    const parentMessage = messages.find(m => m.id === messageId);
    clearSelection();

    try {
      const currentLevel = Storage.getTextLevel(text) ?? parentMessage?.explanation?.level ?? CognitiveLevel.LEVEL_3;
      const nextLevel = Math.max(0, currentLevel - 1) as CognitiveLevel;

      let inlineExpl: InlineExplanation;

      if (actionType === 'simply') {
        const result = await generateSegmentExplanation(text, currentLevel);
        inlineExpl = {
          id: crypto.randomUUID(),
          selection: text,
          type: 'text',
          content: result,
          level: nextLevel,
          timestamp: Date.now()
        };
      } else {
        if (isGraphElement) {
          const graphCtx = parentMessage?.explanation?.visualDescription || "No context";
          const result = await generateGraphExplanation(text, graphCtx, currentLevel);
          inlineExpl = {
            id: crypto.randomUUID(),
            selection: text,
            type: 'graph',
            content: result,
            level: nextLevel,
            timestamp: Date.now()
          };
        } else {
          const result = await generateTermDefinition(text);
          inlineExpl = {
            id: crypto.randomUUID(),
            selection: text,
            type: 'term',
            content: result,
            level: nextLevel,
            timestamp: Date.now()
          };
        }
      }

      Storage.saveTextLevel(text, nextLevel);

      if (parentMessage) {
        parentMessage.inlineExplanations = [...(parentMessage.inlineExplanations || []), inlineExpl];
        if (isAudioEnabled && actionType === 'simply') {
          handleAudioControl(inlineExpl.id, (inlineExpl.content as InlineTextExplanation).tts, true);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActiveInlineProcessingId(null);
    }
  };

  const menuActions = [
    { label: 'Highlight', icon: Highlighter, id: 'highlight' },
    { label: 'Explain Simply', icon: ChevronDown, id: 'simply' },
    { label: 'What is this?', icon: BookOpen, id: 'meaning' },
    { label: 'Read Aloud', icon: Volume2, id: 'aloud' }
  ];

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') clearSelection();
    if (e.key === 'ArrowRight') setMenuIndex((prev) => (prev + 1) % menuActions.length);
    if (e.key === 'ArrowLeft') setMenuIndex((prev) => (prev - 1 + menuActions.length) % menuActions.length);
    if (e.key === 'Enter') handleInlineAction(menuActions[menuIndex].id as any);
  };

  useEffect(() => {
    if (selection) menuRef.current?.focus();
  }, [selection]);

  const AudioControls = ({ id, text, skipConversion = false }: { id: string; text: string; skipConversion?: boolean }) => {
    const isActive = audioState.id === id;
    const isPlaying = isActive && audioState.status === AudioStatus.PLAYING;
    const isPaused = isActive && audioState.status === AudioStatus.PAUSED;
    const isLoading = isActive && audioState.status === AudioStatus.LOADING;

    return (
      <div className="flex items-center gap-1.5 bg-slate-100/50 p-1 rounded-lg border border-slate-200/50">
        <button 
          onClick={() => handleAudioControl(id, text, skipConversion)}
          disabled={isLoading}
          className={`p-1.5 rounded-md transition-all ${
            isPlaying ? 'bg-indigo-600 text-white shadow-sm' : 'hover:bg-indigo-50 text-slate-500 hover:text-indigo-600'
          }`}
        >
          {isLoading ? <Loader2 size={12} className="animate-spin" /> : isPlaying ? <Pause size={12} /> : <Play size={12} />}
        </button>
        {isActive && (isPlaying || isPaused) && (
          <button 
            onClick={handleStopAudio}
            className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50"
          >
            <Square size={12} />
          </button>
        )}
      </div>
    );
  };

  const renderInlineContent = (expl: InlineExplanation) => {
    switch (expl.type) {
      case 'text':
        const text = expl.content as InlineTextExplanation;
        return (
          <div className="space-y-4">
             <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Info size={14} className="text-indigo-400" />
                  <p className="text-sm font-bold text-slate-800">{text.summary}</p>
                </div>
                <AudioControls id={expl.id} text={text.tts} skipConversion />
             </div>
             <div className="space-y-2">
               {text.steps.map((step, idx) => (
                 <div key={idx} className="flex gap-3 text-xs text-slate-600 bg-white/50 p-2 rounded-lg border border-indigo-50">
                   <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-600 shrink-0">{idx + 1}</div>
                   <p>{step}</p>
                 </div>
               ))}
             </div>
             {text.example && (
               <div className="p-3 bg-amber-50 rounded-xl border border-amber-100/50 text-xs italic">
                 <span className="font-bold text-amber-700 not-italic mr-2">Example:</span>
                 {text.example}
               </div>
             )}
             {text.terms.length > 0 && (
               <div className="flex flex-wrap gap-2 pt-2 border-t border-indigo-100">
                 {text.terms.map(term => (
                   <button 
                    key={term} 
                    onClick={() => { setSelection({ text: term, messageId: expl.id, rect: null }); handleInlineAction('meaning'); }}
                    className="px-2 py-1 bg-indigo-100 text-[10px] font-bold text-indigo-600 rounded-full hover:bg-indigo-200 transition-colors"
                   >
                     {term}
                   </button>
                 ))}
               </div>
             )}
          </div>
        );
      case 'term':
        const term = expl.content as InlineTermDefinition;
        return (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-800">{term.definition}</p>
            <div className="p-2 bg-slate-100 rounded-lg text-xs italic">
              <span className="font-bold text-slate-600 not-italic mr-1">Context:</span>
              {term.example}
            </div>
            {term.prerequisite && (
              <div className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-50 p-2 rounded-lg">
                <ArrowRight size={10} />
                Prerequisite: {term.prerequisite}
              </div>
            )}
          </div>
        );
      case 'graph':
        const graph = expl.content as InlineGraphExplanation;
        return (
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-indigo-600">
               <Info size={14} />
               <p className="text-sm font-bold">{graph.interpretation}</p>
             </div>
             <div className="text-xs text-slate-600 px-3 border-l-2 border-indigo-200 py-1">
               {graph.axisExplain}
             </div>
             <div className="p-2 bg-emerald-50 rounded-lg text-xs border border-emerald-100">
                <span className="font-bold text-emerald-700 mr-1">Scenario:</span>
                {graph.realExample}
             </div>
             <div className="text-[10px] font-bold text-slate-400 italic">
               Hint: {graph.simpleGraphHint}
             </div>
          </div>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      <div className="flex-1 overflow-y-auto space-y-6 pr-2 scroll-smooth">
        {messages.map((msg, i) => (
          <div 
            key={msg.id} 
            className={`flex flex-col gap-3 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            onMouseEnter={() => setHoveredMessageId(msg.id)}
            onMouseLeave={() => setHoveredMessageId(null)}
          >
            {msg.role === 'assistant' ? (
              <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-lg shadow-slate-200/50 overflow-hidden group relative">
                
                {/* Delete Button (Visible on Hover) */}
                {hoveredMessageId === msg.id && onDeleteMessage && (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDeleteMessage(msg.id); }}
                        className="absolute top-2 right-2 p-1.5 bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-full transition-all z-20"
                        title="Delete this explanation"
                    >
                        <Trash2 size={14} />
                    </button>
                )}

                {/* 1-Click Instructor Question Card */}
                {msg.instructorQuestion ? (
                   <div className="bg-indigo-50/50">
                     <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between bg-indigo-50/50">
                       <div className="flex items-center gap-2">
                         <MessageCircleQuestion className="text-indigo-600" size={16} />
                         <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                           Suggested Instructor Email
                         </span>
                       </div>
                       <button
                         onClick={() => handleCopyQuestion(msg.id, msg.instructorQuestion!.subject, msg.instructorQuestion!.body)}
                         className={`p-1.5 rounded-lg flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest transition-all ${
                           copiedQuestionId === msg.id 
                           ? 'bg-emerald-100 text-emerald-700' 
                           : 'bg-white border border-indigo-100 text-indigo-600 hover:bg-indigo-100'
                         }`}
                       >
                         {copiedQuestionId === msg.id ? <Check size={12} /> : <Copy size={12} />}
                         {copiedQuestionId === msg.id ? 'Copied' : 'Copy'}
                       </button>
                     </div>
                     <div className="p-6 md:p-8 space-y-4">
                       <p className="text-sm text-slate-600 italic mb-4">
                         "Since this topic is still tricky after simplifying, it might be best to ask your instructor. Here is a draft you can copy:"
                       </p>
                       <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
                         <div>
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Subject</span>
                           <div className="text-sm font-bold text-slate-800">{msg.instructorQuestion.subject}</div>
                         </div>
                         <div className="h-px bg-slate-100" />
                         <div>
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Body</span>
                           <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{msg.instructorQuestion.body}</div>
                         </div>
                       </div>
                     </div>
                   </div>
                ) : (
                  <>
                    <div className="px-6 py-3 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                          <Sparkles size={12} />
                        </div>
                        <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                          {msg.isSummary ? 'Success Step' : `Level ${msg.explanation?.level ?? 'AI'} Adaptation`}
                        </span>
                        {audioState.id === msg.id && audioState.status === AudioStatus.PLAYING && (
                          <div className="flex items-center gap-0.5 ml-1 h-3">
                            <div className="w-0.5 h-full bg-indigo-500 animate-pulse" />
                            <div className="w-0.5 h-2/3 bg-indigo-500 animate-pulse delay-75" />
                            <div className="w-0.5 h-full bg-indigo-500 animate-pulse delay-150" />
                          </div>
                        )}
                      </div>
                      {msg.explanation?.voiceText && (
                        <div className="pr-6">
                            <AudioControls id={msg.id} text={msg.explanation.voiceText} skipConversion />
                        </div>
                      )}
                    </div>

                    <div 
                      className="p-6 md:p-8"
                      onMouseUp={() => handleTextSelection(msg.id)}
                      onKeyUp={() => handleTextSelection(msg.id)}
                    >
                      {/* Generated Visual Display */}
                      {msg.generatedVisual && (
                         <div className="mb-6 rounded-2xl overflow-hidden border border-indigo-100 shadow-md">
                           <img src={msg.generatedVisual} alt="Simplified Visual" className="w-full h-auto object-cover max-h-80 bg-slate-50" />
                           <div className="bg-indigo-50 p-2 text-center text-[10px] text-indigo-600 font-bold uppercase tracking-widest">
                              Simplified Diagram (AI Generated)
                           </div>
                         </div>
                      )}

                      <div className="prose prose-slate max-w-none text-sm text-slate-800 leading-relaxed prose-p:mb-4 selection:bg-indigo-100 selection:text-indigo-900">
                        <ReactMarkdown components={{ strong: HighlightedTerm as any }}>
                            {msg.content}
                        </ReactMarkdown>
                      </div>

                      {msg.inlineExplanations && msg.inlineExplanations.length > 0 && (
                        <div className="mt-8 space-y-6">
                          <div className="h-px bg-slate-100 w-full mb-4" />
                          {msg.inlineExplanations.map((expl) => (
                            <div key={expl.id} className="p-6 bg-indigo-50/30 rounded-2xl border border-indigo-100/50 animate-in slide-in-from-left duration-300 relative group/inline">
                              <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <Quote size={12} className="text-indigo-400" />
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Focusing on Selection (L{expl.level})</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{expl.type} mode</span>
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-500 italic mb-4 px-3 border-l-2 border-slate-200">"{expl.selection}"</p>
                              <div className="inline-adaptation-content">
                                {renderInlineContent(expl)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.explanation?.visualDescription && (
                        <div 
                          className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs italic text-slate-600 flex gap-3 cursor-help hover:bg-slate-100 transition-colors"
                          onMouseUp={(e) => { e.stopPropagation(); handleTextSelection(msg.id, true); }}
                        >
                          <HelpCircle size={14} className="shrink-0 text-slate-400 mt-0.5" />
                          <p>{msg.explanation.visualDescription}</p>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Footer Buttons */}
                {!msg.isSummary && !msg.isVerificationPrompt && !msg.instructorQuestion && i === messages.length - 1 && !isProcessing && (
                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col gap-2">
                    {msg.canSimplifyVisual && onSimplifyVisual && !msg.generatedVisual && (
                         <button 
                            onClick={() => onSimplifyVisual(msg.id, msg.explanation?.visualDescription || msg.content)}
                            className="w-full py-2 bg-yellow-100 text-yellow-800 font-bold text-xs rounded-xl hover:bg-yellow-200 transition-all flex items-center justify-center gap-2 border border-yellow-200"
                         >
                            <ImageIcon size={14} />
                            Get Easier Image
                         </button>
                    )}
                    
                    <div className="flex items-center gap-3 w-full">
                        <button 
                          onClick={onLevelDown}
                          className="flex-1 py-3 bg-white border border-slate-200 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                        >
                          <ChevronDown size={14} />
                          {msg.explanation?.level === 0 ? "Ask Instructor" : "Still confusing"}
                        </button>
                        <button 
                          onClick={onUnderstand}
                          className="flex-1 py-3 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 size={14} />
                          I understand
                        </button>
                    </div>
                  </div>
                )}
                
                {/* Explain-It-Back Input Mode */}
                {msg.isVerificationPrompt && i === messages.length - 1 && !isProcessing && (
                  <div className="p-4 bg-slate-50 border-t border-slate-100">
                    <div className="relative">
                      <textarea
                        ref={verificationInputRef}
                        value={verificationInput}
                        onChange={(e) => setVerificationInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleVerificationSend();
                          }
                        }}
                        placeholder="Type your explanation here..."
                        className="w-full min-h-[80px] p-4 pr-12 bg-white border border-indigo-200 rounded-2xl focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none text-sm resize-none"
                      />
                      <button
                        onClick={handleVerificationSend}
                        disabled={!verificationInput.trim()}
                        className="absolute right-3 bottom-3 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 transition-all"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                    <div className="flex justify-between items-center mt-2 px-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Explain-It-Back Mode</span>
                      <span className="text-[10px] text-slate-400 italic">Or use voice command above</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // User Message
              <div className="bg-slate-100 text-slate-600 text-xs font-bold py-2 px-4 rounded-2xl border border-slate-200 italic max-w-xl relative group">
                {msg.content}
                {hoveredMessageId === msg.id && onDeleteMessage && (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDeleteMessage(msg.id); }}
                        className="absolute -top-2 -right-2 p-1 bg-white border border-slate-200 text-slate-400 hover:text-red-500 rounded-full transition-all shadow-sm z-20"
                        title="Delete this message"
                    >
                        <Trash2 size={12} />
                    </button>
                )}
              </div>
            )}
            
            {activeInlineProcessingId === msg.id && (
              <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 rounded-full animate-pulse">
                <Loader2 size={12} className="animate-spin text-indigo-600" />
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Adjusting perspective...</span>
              </div>
            )}
          </div>
        ))}
        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 flex items-center gap-3 shadow-sm">
              <Loader2 size={18} className="animate-spin text-indigo-600" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {selection && (
        <div 
          ref={menuRef}
          tabIndex={0}
          onKeyDown={handleMenuKeyDown}
          className="fixed z-[100] bg-slate-900 text-white rounded-xl shadow-2xl flex items-center p-1 gap-1 border border-slate-800 animate-in zoom-in-95 duration-100 outline-none"
          style={{ 
            top: selection.rect ? `${selection.rect.top - 50}px` : '50%', 
            left: selection.rect ? `${selection.rect.left + selection.rect.width / 2}px` : '50%',
            transform: selection.rect ? 'translateX(-50%)' : 'translate(-50%, -50%)'
          }}
        >
          {menuActions.map((action, idx) => (
            <React.Fragment key={action.id}>
              <button 
                onClick={() => handleInlineAction(action.id as any)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap ${
                  menuIndex === idx ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                <action.icon size={12} className={menuIndex === idx ? 'text-white' : 'text-indigo-400'} />
                {action.label}
              </button>
              {idx < menuActions.length - 1 && <div className="w-px h-4 bg-slate-800" />}
            </React.Fragment>
          ))}
        </div>
      )}

      {audioState.status !== AudioStatus.IDLE && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl border border-slate-800 flex items-center gap-4 z-[100] animate-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2">
            <Headphones size={16} className="text-indigo-400" />
            <span className="text-[10px] font-black uppercase tracking-widest">Narrator Active</span>
          </div>
          <div className="w-px h-4 bg-slate-700" />
          <div className="flex items-center gap-2">
            <button 
              onClick={() => audioState.status === AudioStatus.PLAYING ? narrator.pause() : narrator.resume()}
              className="p-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors"
            >
              {audioState.status === AudioStatus.PLAYING ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button 
              onClick={handleStopAudio}
              className="p-2 bg-slate-800 hover:bg-red-900 rounded-lg transition-colors"
            >
              <Square size={14} />
            </button>
          </div>
          {audioState.status === AudioStatus.PLAYING && (
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`w-0.5 bg-indigo-400 animate-pulse`} style={{ height: `${Math.random() * 100}%`, animationDelay: `${i * 100}ms` }} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatThread;
