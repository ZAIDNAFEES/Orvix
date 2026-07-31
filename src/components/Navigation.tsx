import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ActivityDrawer } from './ActivityDrawer';
import { 
  PenTool, 
  Settings, 
  Sun, 
  Moon, 
  Plus, 
  LogOut, 
  Sparkles,
  ChevronDown,
  UserPlus,
  Zap,
  Activity
} from 'lucide-react';

interface NavigationProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup' | 'forgot') => void;
}

export const Navigation: React.FC<NavigationProps> = ({ onOpenAuthModal }) => {
  const { activeView, setActiveView, darkMode, toggleDarkMode, publishJobs } = useApp();
  const { currentUser, userProfile, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);

  const primaryNavItems = [
    { id: 'composer', label: 'Create Post', icon: PenTool },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] as const;

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0F]/80 backdrop-blur-xl border-b border-white/[0.08] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo & Brand Identity */}
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => setActiveView('dashboard')}
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-indigo-500/25 border border-white/20 transition-transform group-hover:scale-105 duration-200">
                O
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-[#0A0A0F]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-white group-hover:text-indigo-200 transition-colors">
                  Orvix<span className="text-indigo-400 font-normal">.ai</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  <Sparkles className="w-2.5 h-2.5 text-amber-300" /> Pro
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                Media & Content Hub
              </p>
            </div>
          </div>

          {/* Center Navigation Bar (Floating Glass Pill) */}
          <nav className="hidden md:flex items-center gap-1 bg-[#121218]/90 p-1.5 rounded-full border border-white/[0.08] shadow-2xl backdrop-blur-md">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30 font-bold scale-[1.02]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls & Profile */}
          <div className="flex items-center gap-2.5">
            {/* Quick Post Button */}
            <button
              onClick={() => setActiveView('composer')}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 rounded-full text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:brightness-110 active:scale-95 shadow-lg shadow-indigo-600/25 transition-all duration-200 border border-white/10"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Create Post</span>
            </button>

            {/* Activity & Queue Drawer Trigger */}
            <button
              onClick={() => setShowActivityDrawer(true)}
              className="relative p-2.5 rounded-full text-slate-400 hover:text-white bg-[#121218] hover:bg-white/[0.08] border border-white/[0.08] transition-colors"
              title="Activity & Publish Queue"
            >
              <Activity className="w-4 h-4 text-indigo-400" />
              {publishJobs.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-[9px] font-bold text-white flex items-center justify-center ring-2 ring-[#0A0A0F]">
                  {publishJobs.length}
                </span>
              )}
            </button>

            {/* Dark/Light Mode Switcher */}
            <button
              onClick={toggleDarkMode}
              className="p-2.5 rounded-full text-slate-400 hover:text-white bg-[#121218] hover:bg-white/[0.08] border border-white/[0.08] transition-colors"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>

            {/* User Account Dropdown */}
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-[#121218] hover:bg-white/[0.08] border border-white/[0.08] transition-all"
                >
                  <img
                    src={userProfile?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                    alt="User avatar"
                    className="w-7 h-7 rounded-full object-cover ring-2 ring-indigo-500/40"
                  />
                  <span className="hidden lg:inline text-xs font-bold text-slate-200 truncate max-w-[100px]">
                    {userProfile?.displayName?.split(' ')[0] || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Dropdown Menu */}
                {showProfileMenu && (
                  <div className="absolute right-0 mt-3 w-60 rounded-3xl bg-[#121218] shadow-2xl border border-white/10 py-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-2.5 border-b border-white/[0.08]">
                      <p className="text-xs font-bold text-white truncate">
                        {userProfile?.displayName || currentUser.email}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {currentUser.email}
                      </p>
                      <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        <Zap className="w-3 h-3 text-emerald-400" /> Pro Member
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setActiveView('settings');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white flex items-center gap-2.5 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-slate-400" /> Settings
                    </button>

                    <div className="my-1.5 border-t border-white/[0.08]" />

                    <button
                      onClick={async () => {
                        setShowProfileMenu(false);
                        await logout();
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-bold text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenAuthModal('signin')}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-300 hover:text-white hover:bg-white/[0.08] border border-white/10 transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => onOpenAuthModal('signup')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors border border-indigo-400/30 shadow-md shadow-indigo-600/20"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121218]/95 backdrop-blur-xl border-t border-white/10 px-3 py-2 flex items-center justify-around shadow-2xl">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center gap-1 p-1.5 rounded-2xl text-[10px] font-semibold transition-all ${
                isActive
                  ? 'text-indigo-400 font-bold bg-indigo-500/15'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[56px]">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Activity Drawer Component */}
      <ActivityDrawer
        isOpen={showActivityDrawer}
        onClose={() => setShowActivityDrawer(false)}
      />
    </header>
  );
};
