
import React, { useState } from 'react';
import { UserSettings } from '../types';
import { X, MessageSquare, Check, LogOut } from 'lucide-react';

interface SettingsModalProps {
  settings: UserSettings;
  onSave: (settings: UserSettings) => void;
  onClose: () => void;
  onSignOut: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose, onSignOut }) => {
  const [localSettings, setLocalSettings] = useState(settings);

  const toggleExplainItBack = () => {
    setLocalSettings(prev => ({ ...prev, explainItBackEnabled: !prev.explainItBackEnabled }));
  };

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-lg font-black text-slate-900 tracking-tight">Preferences</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="flex items-start gap-4">
            <div className={`mt-1 p-2 rounded-xl transition-colors ${localSettings.explainItBackEnabled ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
              <MessageSquare size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-bold text-slate-900">Explain-It-Back Mode</h3>
                <button 
                  onClick={toggleExplainItBack}
                  className={`relative w-11 h-6 rounded-full transition-colors ${localSettings.explainItBackEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
                >
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${localSettings.explainItBackEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                When enabled, the AI will ask you to explain concepts back to verify understanding before moving to the next section. Disabling this will allow you to proceed immediately.
              </p>
            </div>
          </div>
          
          <div className="pt-4 border-t border-slate-100">
             <button 
               onClick={onSignOut}
               className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 text-red-600 font-bold hover:bg-red-100 transition-colors"
             >
               <LogOut size={16} />
               Sign Out
             </button>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button 
            onClick={handleSave}
            className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all flex items-center gap-2"
          >
            <Check size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
