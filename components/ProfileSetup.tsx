
import React, { useState } from 'react';
import { User, GraduationCap, Building2, ChevronRight, Loader2, BookOpen, Users, LogIn, HeartPulse, Check } from 'lucide-react';
import { DatabaseService } from '../services/database';
import { UserProfile, UserRole, SupportNeed } from '../types';

interface ProfileSetupProps {
  onComplete: (profile: UserProfile) => void;
}

const ProfileSetup: React.FC<ProfileSetupProps> = ({ onComplete }) => {
  const [isLoginMode, setIsLoginMode] = useState(false);
  
  // Registration State
  const [formData, setFormData] = useState<{
    fullName: string;
    university: string;
    year: string;
    role: UserRole;
    supportNeeds: SupportNeed[];
  }>({
    fullName: '',
    university: '',
    year: 'Undergrad',
    role: 'Student',
    supportNeeds: []
  });

  // Login State
  const [loginName, setLoginName] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.university) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const profile = await DatabaseService.createUserProfile(formData);
      setTimeout(() => {
        onComplete(profile);
      }, 800);
    } catch (err) {
      console.error(err);
      setError("Failed to create profile.");
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginName.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      // Simulate network delay
      await new Promise(r => setTimeout(r, 600));
      
      const profile = await DatabaseService.loginUser(loginName);
      
      if (profile) {
        onComplete(profile);
      } else {
        setError("User not found. Please check spelling or create a new profile.");
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      setError("Login failed.");
      setIsSubmitting(false);
    }
  };

  const toggleSupportNeed = (need: SupportNeed) => {
    setFormData(prev => {
      const exists = prev.supportNeeds.includes(need);
      if (exists) {
        return { ...prev, supportNeeds: prev.supportNeeds.filter(n => n !== need) };
      } else {
        return { ...prev, supportNeeds: [...prev.supportNeeds, need] };
      }
    });
  };

  const roles: { id: UserRole; label: string; icon: React.ElementType }[] = [
    { id: 'Student', label: 'Student', icon: GraduationCap },
    { id: 'TA', label: 'TA', icon: Users },
    { id: 'Professor', label: 'Professor', icon: BookOpen },
  ];

  const supportOptions: SupportNeed[] = ['ADHD', 'Dyslexia', 'Slow Learner', 'Neurodivergent'];

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl mx-auto flex items-center justify-center text-white mb-4 shadow-lg shadow-indigo-200">
            {isLoginMode ? <LogIn size={32} /> : <User size={32} />}
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {isLoginMode ? 'Welcome Back' : 'Create Profile'}
          </h2>
          <p className="text-slate-500 text-sm mt-2">
            {isLoginMode 
              ? 'Enter your name to access your study history.' 
              : 'Initialize your academic profile in the database.'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-100 rounded-xl text-center">
            <p className="text-xs font-bold text-red-600">{error}</p>
          </div>
        )}

        {isLoginMode ? (
          // LOGIN FORM
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-3">Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={e => setLoginName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800"
                  placeholder="Enter your full name"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-6 bg-indigo-600 text-white py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-xl shadow-indigo-100"
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Log In'}
            </button>
            
            <div className="text-center pt-2">
              <button 
                type="button"
                onClick={() => { setIsLoginMode(false); setError(null); }}
                className="text-xs font-bold text-slate-400 hover:text-indigo-600"
              >
                Create a new account instead
              </button>
            </div>
          </form>
        ) : (
          // REGISTER FORM
          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-3">I am a...</label>
              <div className="grid grid-cols-3 gap-3">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, role: r.id })}
                    className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                      formData.role === r.id 
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700' 
                        : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-indigo-200'
                    }`}
                  >
                    <r.icon size={20} />
                    <span className="text-xs font-bold">{r.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-3">Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={e => setFormData({...formData, fullName: e.target.value})}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800"
                  placeholder={formData.role === 'Professor' ? "Dr. Jane Doe" : "Jane Doe"}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-3">School Name</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={formData.university}
                  onChange={e => setFormData({...formData, university: e.target.value})}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800"
                  placeholder="Search or enter school name..."
                />
              </div>
            </div>

            {formData.role !== 'Professor' && (
              <>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-3">Education Level</label>
                  <div className="relative">
                    <select
                      value={formData.year}
                      onChange={e => setFormData({...formData, year: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800 appearance-none"
                    >
                      <option>Middle School</option>
                      <option>High School</option>
                      <option>Undergrad</option>
                      <option>Grad</option>
                      <option>PhD</option>
                    </select>
                    <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 rotate-90" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 pl-3">
                     <HeartPulse size={14} className="text-slate-400" />
                     <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Learning Support (Optional)</label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {supportOptions.map((option) => {
                      const isSelected = formData.supportNeeds.includes(option);
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => toggleSupportNeed(option)}
                          className={`flex items-center justify-between px-3 py-3 rounded-xl border-2 transition-all text-xs font-bold ${
                            isSelected
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                              : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          {option}
                          {isSelected && <Check size={14} className="text-emerald-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-6 bg-indigo-600 text-white py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-xl shadow-indigo-100"
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Create Account'}
            </button>
            
            <div className="text-center pt-2">
              <button 
                type="button"
                onClick={() => { setIsLoginMode(true); setError(null); }}
                className="text-xs font-bold text-slate-400 hover:text-indigo-600"
              >
                Already have an account? Log In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ProfileSetup;
