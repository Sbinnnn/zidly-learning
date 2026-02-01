
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { StudySession, Summary, CognitiveLevel, Message, DocumentSection, SectionSummary, UserProfile, Flashcard, QuizQuestion, UserSettings, AudioStatus } from './types';
import { Storage } from './services/storage';
import { DatabaseService } from './services/database';
import { generateExplanation, generateSummary, processVoiceInput, analyzeDocumentStructure, generateSectionSummary, generateFinalExport, verifyUnderstanding, generateInstructorQuestion, generateFlashcards, generateQuiz, explainVisualSegment, generateSimplifiedIllustration } from './services/geminiService';
import { playAudio, narrator } from './services/audioService';
import { VoiceCoachService, CoachIntent } from './services/voiceCoach';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MaterialViewer from './components/MaterialViewer';
import ChatThread from './components/ChatThread';
import SummaryDrawer from './components/SummaryDrawer';
import MaterialUploader from './components/MaterialUploader';
import ProfileSetup from './components/ProfileSetup';
import StudyTools from './components/StudyTools';
import ProgressDashboard from './components/ProgressDashboard';
import SettingsModal from './components/SettingsModal';
import WelcomeScreen from './components/WelcomeScreen';
import { PlusCircle, Loader2, BookOpen, AlertCircle, X } from 'lucide-react';

const App: React.FC = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [viewingSummary, setViewingSummary] = useState<Summary | null>(null);
  const [showUploader, setShowUploader] = useState(false);
  
  const [activeTool, setActiveTool] = useState<{ type: 'flashcards' | 'quiz', data: any } | null>(null);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>({ explainItBackEnabled: true });
  
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [isCoachActive, setIsCoachActive] = useState(false);
  const [coachStatus, setCoachStatus] = useState<string>('Idle');
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const coachRecognitionRef = useRef<any>(null);

  useEffect(() => {
    const initApp = async () => {
      setSettings(Storage.getSettings());
      try {
        const profile = await DatabaseService.getUserProfile();
        setUserProfile(profile);

        if (profile) {
          const savedSessions = await DatabaseService.getSessions(profile.id);
          setSessions(savedSessions);
          if (savedSessions.length > 0) setActiveSessionId(savedSessions[0].id);

          const savedSummaries = await DatabaseService.getSummaries(profile.id);
          setSummaries(savedSummaries);
        } else {
          const savedSessions = Storage.getSessions();
          setSessions(savedSessions);
        }
      } catch (e) {
        console.error("Failed to load data", e);
      } finally {
        setLoadingProfile(false);
      }
    };
    initApp();
  }, []);

  useEffect(() => {
    const handleAudioStatus = (status: AudioStatus) => {
      const speaking = status === AudioStatus.PLAYING || status === AudioStatus.LOADING;
      setIsAISpeaking(speaking);
    };
    narrator.addListener(handleAudioStatus);
    return () => narrator.removeListener(handleAudioStatus);
  }, []);

  useEffect(() => {
    Storage.saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    Storage.saveSummaries(summaries);
  }, [summaries]);

  const activeSession = useMemo(() => 
    sessions.find(s => s.id === activeSessionId) || null,
  [sessions, activeSessionId]);

  const handleSignOut = async () => {
    await DatabaseService.logoutUser();
    setUserProfile(null);
    setShowSettings(false);
    setActiveSessionId(null);
    setSessions([]);
    setSummaries([]);
    setHasStarted(false);
  };

  useEffect(() => {
    const shouldListen = isCoachActive && !isAISpeaking;

    if (shouldListen) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        if (coachRecognitionRef.current) return;

        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = false;
        rec.lang = 'en-US';

        rec.onstart = () => setCoachStatus('Listening...');
        
        rec.onresult = (event: any) => {
          if (narrator.getStatus() === AudioStatus.PLAYING || narrator.getStatus() === AudioStatus.LOADING) return;

          const last = event.results.length - 1;
          const transcript = event.results[last][0].transcript;
          console.log("Coach heard:", transcript);
          handleCoachCommand(transcript);
        };

        rec.onerror = (event: any) => {
          console.error("Coach error:", event.error);
          setCoachStatus('Error');
          if (event.error !== 'aborted' && isCoachActive) {
             setTimeout(() => { 
                if (isCoachActive && !isAISpeaking) {
                    try { rec.start(); } catch(e){} 
                }
             }, 1000);
          }
        };

        rec.onend = () => {
          setCoachStatus('Idle');
          coachRecognitionRef.current = null;
          if (isCoachActive && !isAISpeaking) {
            try { rec.start(); } catch (e) { console.log("Coach restart blocked", e); }
          }
        };

        coachRecognitionRef.current = rec;
        try { rec.start(); } catch(e) { console.error(e); }
      }
    } else {
      if (coachRecognitionRef.current) {
        try {
            coachRecognitionRef.current.stop();
        } catch(e) {}
        coachRecognitionRef.current = null;
      }
      setCoachStatus(isAISpeaking ? 'Speaking...' : 'Off');
    }
    
    return () => {
       if (coachRecognitionRef.current) {
           try { coachRecognitionRef.current.stop(); } catch(e) {}
           coachRecognitionRef.current = null;
       }
    };
  }, [isCoachActive, isAISpeaking]);

  const handleCoachCommand = async (transcript: string) => {
    const intent = VoiceCoachService.analyzeIntent(transcript);
    console.log("Coach Intent:", intent);
    setCoachStatus(`Processing: ${intent}`);
    setTimeout(() => setCoachStatus('Listening...'), 2000);

    if (intent === 'STOP_AUDIO') {
        narrator.stop();
        setIsAudioEnabled(false);
        return;
    }

    narrator.stop();

    switch (intent) {
      case 'OPEN_DASHBOARD':
        setShowDashboard(true);
        setShowUploader(false);
        break;
      case 'NEW_SESSION':
        setShowUploader(true);
        setShowDashboard(false);
        break;
      case 'LOWER_LEVEL':
        if (activeSession) handleLevelChange('down');
        break;
      case 'HIGHER_LEVEL':
        if (activeSession) handleLevelChange('up');
        break;
      case 'EXPLAIN_VISUALLY':
        if (activeSession) {
          const context = activeSession.messages[activeSession.messages.length - 1]?.content || activeSession.material.substring(0, 500);
          const lastMsgId = activeSession.messages[activeSession.messages.length - 1]?.id;
          if (lastMsgId) handleSimplifyVisual(lastMsgId, context);
        }
        break;
      case 'GENERATE_QUIZ':
        if (activeSession) handleGenerateQuiz();
        break;
      case 'GENERATE_CARDS':
        if (activeSession) handleGenerateFlashcards();
        break;
      case 'GENERAL_QUERY':
        handleVoiceInput(transcript);
        break;
      default:
        break;
    }
  };

  const handleError = (e: any) => {
    console.error(e);
    let msg = "An unexpected error occurred.";
    if (e.message?.includes('quota')) {
      msg = "API Quota Exceeded. The system is momentarily paused. Please wait a few moments and try again.";
    } else if (e.message) {
      msg = e.message;
    }
    setError(msg);
    setIsProcessing(false);
  };

  const handleSaveSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    Storage.saveSettings(newSettings);
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!activeSession) return;
    const updatedSession = {
      ...activeSession,
      messages: activeSession.messages.filter(m => m.id !== messageId)
    };
    setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
    await DatabaseService.updateSession(updatedSession);
  };

  const handleClearMessages = async () => {
    if (!activeSession) return;
    if (window.confirm("Are you sure you want to clear all explanations for this session? This cannot be undone.")) {
      const updatedSession = { ...activeSession, messages: [] };
      setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
      await DatabaseService.updateSession(updatedSession);
    }
  };

  const handleUpdateMessage = async (messageId: string, newContent: string) => {
    if (!activeSession) return;
    const updatedSession = {
      ...activeSession,
      messages: activeSession.messages.map(m => m.id === messageId ? { ...m, content: newContent } : m)
    };
    setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
    await DatabaseService.updateSession(updatedSession);
  };

  const createNewSession = async (text: string, image?: string) => {
    setError(null);
    setShowUploader(false);

    const newSession: StudySession = {
      id: crypto.randomUUID(),
      title: 'New Session',
      date: Date.now(),
      status: 'active',
      material: text,
      image,
      currentLevel: CognitiveLevel.LEVEL_3,
      baselineLevel: CognitiveLevel.LEVEL_3,
      messages: [],
      sections: undefined,
      activeSectionIndex: 0,
      sectionSummaries: []
    };

    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    
    if (userProfile) {
        await DatabaseService.createSession(userProfile.id, newSession);
    }
    
    setIsProcessing(true);
    
    try {
      // 1. Analyze Document Structure
      const sections = await analyzeDocumentStructure(text);
      const title = sections[0]?.title || text.substring(0, 40) + '...';
      
      const updatedSessionWithTitle = {
        ...newSession,
        title,
        sections
      };

      setSessions(prev => prev.map(s => s.id === newSession.id ? updatedSessionWithTitle : s));
      await DatabaseService.updateSession(updatedSessionWithTitle);
      
      // 2. Process First Explanation (Lazy load handled in handleSectionSelect)
      await handleSectionSelect(0, updatedSessionWithTitle); 

    } catch (err) {
      handleError(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSectionSelect = async (index: number, sessionOverride?: StudySession) => {
    const session = sessionOverride || activeSession;
    if (!session || !session.sections || !session.sections[index]) return;

    // Update active index immediately for UI responsiveness
    const updatedSession = { ...session, activeSectionIndex: index };
    setSessions(prev => prev.map(s => s.id === session.id ? updatedSession : s));
    await DatabaseService.updateSession(updatedSession);

    // LAZY LOADING CHECK: Do we already have an explanation for this section?
    const existingMessage = session.messages.find(m => m.sectionIndex === index);
    if (existingMessage) {
       // If it exists, we don't need to regenerate.
       // The UI will show the history. User can scroll to it if needed.
       return; 
    }

    // If not, generate explanation
    setIsProcessing(true);
    try {
        const section = session.sections[index];
        const explanation = await generateExplanation(
            section.content, 
            session.currentLevel, 
            session.image,
            false,
            userProfile?.supportNeeds
        );

        const newMessage: Message = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: explanation.text,
            timestamp: Date.now(),
            explanation,
            canSimplifyVisual: !!explanation.visualDescription,
            sectionIndex: index // Track that this explanation belongs to this section
        };

        // Add Verification Prompt if enabled
        const verificationMsg: Message | undefined = settings.explainItBackEnabled ? {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: '',
            timestamp: Date.now() + 1,
            isVerificationPrompt: true,
            sectionIndex: index
        } : undefined;

        const msgs = [...session.messages, newMessage];
        if (verificationMsg) msgs.push(verificationMsg);

        const sessionWithMsg = { ...updatedSession, messages: msgs };
        setSessions(prev => prev.map(s => s.id === session.id ? sessionWithMsg : s));
        await DatabaseService.updateSession(sessionWithMsg);

        if (isAudioEnabled && explanation.voiceText) {
             await playAudio(explanation.voiceText);
        }

    } catch (err) {
        handleError(err);
    } finally {
        setIsProcessing(false);
    }
  };

  const handleVoiceInput = async (text: string) => {
    if (!activeSession) return;
    setIsProcessing(true);
    setError(null);

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    const sessionWithUserMsg = {
      ...activeSession,
      messages: [...activeSession.messages, userMsg]
    };
    setSessions(prev => prev.map(s => s.id === activeSession.id ? sessionWithUserMsg : s));
    await DatabaseService.updateSession(sessionWithUserMsg);

    try {
      const currentContext = activeSession.sections 
        ? activeSession.sections[activeSession.activeSectionIndex || 0].content
        : activeSession.material;

      const explanation = await processVoiceInput(
        text, 
        currentContext, 
        activeSession.currentLevel,
        activeSession.image,
        userProfile?.supportNeeds
      );

      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: explanation.text,
        timestamp: Date.now(),
        explanation,
        canSimplifyVisual: !!explanation.visualDescription,
        sectionIndex: activeSession.activeSectionIndex
      };

      const updatedSession = {
        ...sessionWithUserMsg,
        currentLevel: explanation.level,
        messages: [...sessionWithUserMsg.messages, aiMsg]
      };

      setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
      await DatabaseService.updateSession(updatedSession);

      if (isAudioEnabled && explanation.voiceText) {
        await playAudio(explanation.voiceText);
      }
    } catch (err) {
      handleError(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLevelChange = async (direction: 'up' | 'down') => {
    if (!activeSession) return;
    
    // Boundary checks
    if (direction === 'up' && activeSession.currentLevel >= CognitiveLevel.LEVEL_3) return;
    if (direction === 'down' && activeSession.currentLevel <= CognitiveLevel.LEVEL_0) {
      // Trigger Instructor Email Generation
      setIsProcessing(true);
      try {
        const lastMsg = activeSession.messages[activeSession.messages.length - 1];
        // Remove verification prompt if it's the last one
        const contextMsg = lastMsg.isVerificationPrompt ? activeSession.messages[activeSession.messages.length - 2] : lastMsg;
        
        const question = await generateInstructorQuestion(
             activeSession.sections ? activeSession.sections[activeSession.activeSectionIndex || 0].content : activeSession.material,
             contextMsg.content
        );

        const emailMsg: Message = {
           id: crypto.randomUUID(),
           role: 'assistant',
           content: "I've drafted an email for your instructor.",
           timestamp: Date.now(),
           instructorQuestion: question,
           sectionIndex: activeSession.activeSectionIndex
        };

        const updated = {
            ...activeSession,
            messages: [...activeSession.messages, emailMsg]
        };
        setSessions(prev => prev.map(s => s.id === activeSession.id ? updated : s));
        await DatabaseService.updateSession(updated);
      } catch (err) {
          handleError(err);
      } finally {
          setIsProcessing(false);
      }
      return;
    }

    const newLevel = direction === 'up' 
      ? activeSession.currentLevel + 1 
      : activeSession.currentLevel - 1;

    setIsProcessing(true);
    setError(null);

    try {
      const currentContext = activeSession.sections 
        ? activeSession.sections[activeSession.activeSectionIndex || 0].content
        : activeSession.material;

      const explanation = await generateExplanation(
          currentContext, 
          newLevel, 
          activeSession.image,
          direction === 'down',
          userProfile?.supportNeeds
      );
      
      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: explanation.text,
        timestamp: Date.now(),
        explanation,
        canSimplifyVisual: !!explanation.visualDescription,
        sectionIndex: activeSession.activeSectionIndex
      };

      const verificationMsg: Message | undefined = settings.explainItBackEnabled ? {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: '',
          timestamp: Date.now() + 1,
          isVerificationPrompt: true,
          sectionIndex: activeSession.activeSectionIndex
      } : undefined;

      const newMessages = [...activeSession.messages, aiMsg];
      if (verificationMsg) newMessages.push(verificationMsg);

      const updatedSession = {
        ...activeSession,
        currentLevel: newLevel,
        messages: newMessages
      };

      setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
      await DatabaseService.updateSession(updatedSession);

      if (isAudioEnabled && explanation.voiceText) {
        await playAudio(explanation.voiceText);
      }
    } catch (err) {
      handleError(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVerificationSubmit = async (text: string) => {
    if (!activeSession) return;
    setIsProcessing(true);
    
    // Remove the prompt
    const cleanMessages = activeSession.messages.filter(m => !m.isVerificationPrompt);
    
    const userMsg: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
        timestamp: Date.now()
    };
    
    // Add user message to UI immediately
    let updatedSession = { ...activeSession, messages: [...cleanMessages, userMsg] };
    setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
    
    try {
        const feedback = await verifyUnderstanding(
            activeSession.sections ? activeSession.sections[activeSession.activeSectionIndex || 0].content : activeSession.material,
            text
        );
        
        const feedbackMsg: Message = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: feedback,
            timestamp: Date.now() + 1
        };
        
        updatedSession = { ...updatedSession, messages: [...updatedSession.messages, feedbackMsg] };
        setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
        await DatabaseService.updateSession(updatedSession);

        if (isAudioEnabled) {
            await playAudio(feedback);
        }

    } catch (err) {
        handleError(err);
    } finally {
        setIsProcessing(false);
    }
  };

  const handleSimplifyVisual = async (messageId: string, context: string) => {
     if (!activeSession) return;
     setIsProcessing(true);
     try {
        const result = await generateSimplifiedIllustration(context, activeSession.currentLevel);
        
        // Update the message with the visual
        const updatedMessages = activeSession.messages.map(msg => {
            if (msg.id === messageId) {
                return { ...msg, generatedVisual: result.image || undefined };
            }
            return msg;
        });
        
        // Add a new message explaining it
        const explanationMsg: Message = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: `**Simplified Visual Generated:**\n\n${result.text}`,
            timestamp: Date.now(),
            sectionIndex: activeSession.activeSectionIndex
        };

        const updatedSession = {
            ...activeSession,
            messages: [...updatedMessages, explanationMsg]
        };
        
        setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
        await DatabaseService.updateSession(updatedSession);

        if (isAudioEnabled && result.voiceText) {
             await playAudio(result.voiceText);
        }

     } catch (err) {
        handleError(err);
     } finally {
        setIsProcessing(false);
     }
  };

  const handleGenerateFlashcards = async () => {
    if (!activeSession) return;
    setIsProcessing(true);
    try {
        const material = activeSession.sections 
            ? activeSession.sections[activeSession.activeSectionIndex || 0].content 
            : activeSession.material;
            
        const cards = await generateFlashcards(material);
        const updated = { ...activeSession, flashcards: cards };
        setSessions(prev => prev.map(s => s.id === activeSession.id ? updated : s));
        await DatabaseService.updateSession(updated);
        
        setActiveTool({ type: 'flashcards', data: cards });
    } catch (err) {
        handleError(err);
    } finally {
        setIsProcessing(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!activeSession) return;
    setIsProcessing(true);
    try {
        const material = activeSession.sections 
            ? activeSession.sections[activeSession.activeSectionIndex || 0].content 
            : activeSession.material;
            
        const quiz = await generateQuiz(material);
        const updated = { ...activeSession, quiz };
        setSessions(prev => prev.map(s => s.id === activeSession.id ? updated : s));
        await DatabaseService.updateSession(updated);
        
        setActiveTool({ type: 'quiz', data: quiz });
    } catch (err) {
        handleError(err);
    } finally {
        setIsProcessing(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
      </div>
    );
  }

  if (!userProfile) {
    return <ProfileSetup onComplete={(profile) => { setUserProfile(profile); setHasStarted(true); }} />;
  }

  if (!hasStarted) {
    return <WelcomeScreen onStart={() => setHasStarted(true)} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar 
        sessions={sessions}
        activeSessionId={activeSessionId}
        summaries={summaries}
        userProfile={userProfile}
        isProcessing={isProcessing}
        onSelectSession={setActiveSessionId}
        onSelectSummary={setViewingSummary}
        onNewSession={() => setShowUploader(true)}
        onShowDashboard={() => setShowDashboard(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <div className="flex-1 flex flex-col h-full min-w-0">
        <Header 
          session={activeSession} 
          isAudioEnabled={isAudioEnabled}
          onToggleAudio={() => setIsAudioEnabled(!isAudioEnabled)}
          onVoiceInput={handleVoiceInput}
          isRecording={isProcessing} // Disable input while processing
          onGenerateFlashcards={handleGenerateFlashcards}
          onGenerateQuiz={handleGenerateQuiz}
          onClearMessages={handleClearMessages}
          isCoachActive={isCoachActive}
          onToggleCoach={() => setIsCoachActive(!isCoachActive)}
          coachStatus={coachStatus}
        />

        <main className="flex-1 overflow-hidden p-6 relative">
          {error && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-in slide-in-from-top-2">
              <AlertCircle size={20} />
              <p className="text-sm font-bold">{error}</p>
              <button onClick={() => setError(null)}><X size={16} /></button>
            </div>
          )}

          {showUploader ? (
            <div className="max-w-2xl mx-auto mt-10">
              <MaterialUploader onUpload={createNewSession} disabled={isProcessing} />
            </div>
          ) : showDashboard ? (
            <ProgressDashboard sessions={sessions} onClose={() => setShowDashboard(false)} />
          ) : activeSession ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
              <MaterialViewer 
                material={activeSession.material}
                image={activeSession.image}
                sections={activeSession.sections}
                activeSectionIndex={activeSession.activeSectionIndex}
                onSectionSelect={handleSectionSelect}
                sectionSummaries={activeSession.sectionSummaries}
                onSelectionAction={() => {}} 
                onImageRegionSelect={async (crop) => {
                    // Quick explain region
                    const expl = await explainVisualSegment(crop, activeSession.currentLevel);
                    // Add explanation to chat
                    const msg: Message = {
                        id: crypto.randomUUID(),
                        role: 'assistant',
                        content: `**Visual Analysis:**\n\n${expl.text}`,
                        explanation: expl,
                        timestamp: Date.now(),
                        sectionIndex: activeSession.activeSectionIndex
                    };
                    const updated = { ...activeSession, messages: [...activeSession.messages, msg] };
                    setSessions(prev => prev.map(s => s.id === activeSession.id ? updated : s));
                    if (isAudioEnabled && expl.voiceText) playAudio(expl.voiceText);
                }}
              />
              <ChatThread 
                messages={activeSession.messages} 
                isProcessing={isProcessing}
                onLevelDown={() => handleLevelChange('down')}
                onUnderstand={() => {
                    // Mark as complete or move next?
                    // For now, simple visual feedback or move next if section based
                    if (activeSession.sections && activeSession.activeSectionIndex !== undefined && activeSession.activeSectionIndex < activeSession.sections.length - 1) {
                         handleSectionSelect(activeSession.activeSectionIndex + 1);
                    }
                }}
                onVerificationSubmit={handleVerificationSubmit}
                isAudioEnabled={isAudioEnabled}
                onDeleteMessage={handleDeleteMessage}
                onSimplifyVisual={handleSimplifyVisual}
                onUpdateMessage={handleUpdateMessage}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                <PlusCircle size={32} className="text-slate-300" />
              </div>
              <p className="font-bold text-sm">Select a session or create a new one to begin.</p>
            </div>
          )}
        </main>
      </div>

      {viewingSummary && (
        <SummaryDrawer 
          summary={viewingSummary} 
          onClose={() => setViewingSummary(null)} 
          onOpenSession={setActiveSessionId}
        />
      )}

      {activeTool && (
        <StudyTools 
           type={activeTool.type} 
           flashcards={activeTool.type === 'flashcards' ? activeTool.data : undefined}
           quiz={activeTool.type === 'quiz' ? activeTool.data : undefined}
           onClose={() => setActiveTool(null)}
        />
      )}

      {showSettings && (
        <SettingsModal 
           settings={settings}
           onSave={handleSaveSettings}
           onClose={() => setShowSettings(false)}
           onSignOut={handleSignOut}
        />
      )}
    </div>
  );
};

export default App;
