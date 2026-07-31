import React, { useState } from 'react';
import { 
  Sparkles, 
  Check, 
  ArrowRight, 
  Bot, 
  Zap, 
  Calendar, 
  BarChart3, 
  X,
  Target,
  Send
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose }) => {
  const { setActiveView, addNotification } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedGoal, setSelectedGoal] = useState<string>('growth');

  if (!isOpen) return null;

  const handleComplete = async () => {
    localStorage.setItem('orvix_onboarding_completed', 'true');
    addNotification('success', 'Workspace Configured! 🎉', 'Your Media Studio is personalized and ready.');
    onClose();
    setActiveView('dashboard');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#121218] border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8">
        
        {/* Top Progress bar */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-indigo-500/20">
              O
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">Welcome to Orvix AI</h2>
              <p className="text-xs text-slate-400">Step {step} of 3</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((s) => (
              <div 
                key={s} 
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  s === step ? 'w-8 bg-indigo-500' : s < step ? 'w-3 bg-emerald-500' : 'w-3 bg-white/10'
                }`} 
              />
            ))}
            <button 
              onClick={onClose}
              className="ml-4 p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STEP 1: WELCOME & CAPABILITIES */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-200">
            <div className="text-center max-w-md mx-auto space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Media Copilot
              </span>
              <h3 className="text-2xl font-black tracking-tight text-white">
                Supercharge your content workflow
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Orvix automates post drafting, scheduling, and asset management so you can produce content faster.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2 text-center">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-slate-200">Gemini AI Studio</h4>
                <p className="text-[11px] text-slate-400">Generate post captions and hashtags instantly.</p>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2 text-center">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 mx-auto flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-slate-200">Auto Scheduling</h4>
                <p className="text-[11px] text-slate-400">Smart queues schedule posts at specified times.</p>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2 text-center">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-slate-200">Unified Analytics</h4>
                <p className="text-[11px] text-slate-400">Track all published content and scheduling status.</p>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={() => setStep(2)}
                className="w-full sm:w-auto px-6 py-3 rounded-full text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all"
              >
                <span>Continue Setup</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: SELECT GOALS */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-200">
            <div>
              <h3 className="text-xl font-bold text-white">Select your primary content goal</h3>
              <p className="text-xs text-slate-400 mt-1">Choose what you want to achieve with Orvix.</p>
            </div>

            <div className="pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'growth', label: 'Audience Growth', desc: 'Expand reach & brand awareness' },
                  { id: 'leads', label: 'Lead Generation', desc: 'Drive traffic to product & landing pages' },
                  { id: 'community', label: 'Community Engagement', desc: 'Build loyal followers & conversations' },
                ].map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGoal(g.id)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      selectedGoal === g.id
                        ? 'bg-purple-600/20 border-purple-500 text-white font-bold'
                        : 'bg-white/[0.02] border-white/5 text-slate-400 hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-100">{g.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-full text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="px-6 py-3 rounded-full text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: READY & LAUNCH */}
        {step === 3 && (
          <div className="space-y-6 text-center animate-in fade-in slide-in-from-right-4 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-white mx-auto shadow-xl shadow-emerald-500/20">
              <Zap className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-black text-white">Your Workspace is Ready!</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                We've configured your workspace tuned for <span className="text-purple-400 font-bold">{selectedGoal}</span>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 max-w-md mx-auto text-left space-y-2">
              <div className="text-xs font-bold text-indigo-300 flex items-center gap-2">
                <Target className="w-4 h-4" /> Recommended First Step:
              </div>
              <p className="text-xs text-slate-300">
                Click <span className="font-bold text-white">"Create Post"</span> to generate your first post in seconds.
              </p>
            </div>

            <div className="flex justify-center pt-4">
              <button
                onClick={handleComplete}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full text-xs font-extrabold text-white bg-gradient-to-r from-emerald-600 via-teal-500 to-indigo-600 hover:brightness-110 shadow-xl shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all transform active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span>Launch Orvix Studio</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
