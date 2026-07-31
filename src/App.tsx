import React from 'react';
import { YouTubeCard } from './components/YouTubeCard';

export default function App() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-10 font-sans selection:bg-red-500/30">
      <div className="w-full max-w-2xl space-y-6">
        <YouTubeCard />
      </div>
    </div>
  );
}
