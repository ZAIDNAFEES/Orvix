import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  CartesianGrid,
  Cell
} from 'recharts';
import { 
  BarChart2, 
  TrendingUp, 
  Eye, 
  Heart, 
  Share2, 
  Download, 
  Sparkles,
  ArrowUpRight,
  Plus,
  Zap
} from 'lucide-react';

const COLORS = ['#8b5cf6', '#6366f1', '#3b82f6', '#10b981'];

export const AnalyticsView: React.FC = () => {
  const { posts, socialAccounts, setActiveView } = useApp();
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');

  const publishedPosts = posts.filter((p) => p.status === 'published');
  
  const totalFollowers = socialAccounts.reduce((acc, a) => acc + (a.followersCount || 0), 0);
  const totalImpressions = publishedPosts.reduce((acc, p) => acc + (p.analytics?.impressions || 0), 0);
  const totalLikes = publishedPosts.reduce((acc, p) => acc + (p.analytics?.likes || 0), 0);
  const totalClicks = publishedPosts.reduce((acc, p) => acc + (p.analytics?.clicks || 0), 0);
  const avgEngagementRate = totalImpressions > 0 
    ? (((totalLikes + totalClicks) / totalImpressions) * 100).toFixed(1) + '%' 
    : '0.0%';

  // Group published posts by channel for channel reach bar chart
  const platformData = socialAccounts.map((acc) => ({
    name: acc.accountName,
    reach: acc.followersCount || 0,
    platform: acc.platform,
  }));

  // Simple timeline series from real published posts
  const overtimeData = publishedPosts.map((p) => {
    const d = new Date(p.publishedAt || p.createdAt);
    return {
      day: `${d.getMonth() + 1}/${d.getDate()}`,
      impressions: p.analytics?.impressions || 0,
      likes: p.analytics?.likes || 0,
      clicks: p.analytics?.clicks || 0,
    };
  });

  const handleExportCSV = () => {
    const csvRows = [
      ['Post ID', 'Content', 'Status', 'Impressions', 'Likes', 'Clicks'],
      ...posts.map((p) => [
        p.id,
        `"${p.content.replace(/"/g, '""')}"`,
        p.status,
        p.analytics?.impressions || 0,
        p.analytics?.likes || 0,
        p.analytics?.clicks || 0,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Orvix_Analytics_${timeframe}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Analytics</h1>
          <p className="text-xs text-slate-400 mt-1">
            Track views, likes, and audience engagement across your connected accounts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-white/5 p-1 rounded-full border border-white/5">
            {(['7d', '30d', '90d'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase transition-all ${
                  timeframe === tf
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/10 text-xs font-bold text-slate-300 hover:bg-white/5 transition-colors"
          >
            <Download className="w-4 h-4 text-indigo-400" /> Export Report
          </button>
        </div>
      </div>

      {/* KPI Cards Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Audience Reach</span>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">
              {totalFollowers >= 1000 ? (totalFollowers / 1000).toFixed(1) + 'k' : totalFollowers}
            </span>
            <span className="text-xs font-bold text-slate-400 bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
              {socialAccounts.length} Channels
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Combined connected followers</p>
        </div>

        <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Impressions</span>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">
              {totalImpressions >= 1000 ? (totalImpressions / 1000).toFixed(1) + 'k' : totalImpressions}
            </span>
            <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
              Real-time
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Across live broadcasts</p>
        </div>

        <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Avg Engagement Rate</span>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">{avgEngagementRate}</span>
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center gap-0.5">
              <ArrowUpRight className="w-3.5 h-3.5" /> Rate
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Likes & clicks ratio</p>
        </div>

        <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Published Posts</span>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-indigo-400">{publishedPosts.length}</span>
            <span className="text-xs font-bold text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-full border border-purple-500/30 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Active
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Live content items</p>
        </div>
      </div>

      {/* Main Area Chart: Impression Trend */}
      <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Cross-Platform Impressions & Engagement</h2>
            <p className="text-xs text-slate-400 mt-0.5">Performance timeline for {timeframe}</p>
          </div>
        </div>

        {publishedPosts.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center space-y-3 my-4">
            <BarChart2 className="w-10 h-10 text-slate-500 mx-auto" />
            <h3 className="text-sm font-bold text-white">No Published Posts Yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Once you publish posts from Orvix, performance charts and impression tracking will appear here automatically.
            </p>
            <button
              onClick={() => setActiveView('composer')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-colors shadow-md"
            >
              <Plus className="w-4 h-4" /> Create First Post
            </button>
          </div>
        ) : (
          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overtimeData}>
                <defs>
                  <linearGradient id="colorImp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff" opacity={0.05} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '12px' }} />
                <Area type="monotone" dataKey="impressions" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorImp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Grid: Channel Bar Breakdown + Top Posts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Channel Reach Breakdown */}
        <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-4">
          <h2 className="text-base font-bold text-white">Audience Size by Connected Node</h2>
          {socialAccounts.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center space-y-2">
              <p className="text-xs text-slate-400">No social channels linked. Connect channels to visualize node audience reach.</p>
              <button
                onClick={() => setActiveView('accounts')}
                className="px-4 py-2 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-colors"
              >
                Connect Channels
              </button>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.05} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#18181b', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '12px' }} />
                  <Bar dataKey="reach" radius={[12, 12, 0, 0]}>
                    {platformData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Posts Leaderboard */}
        <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-4">
          <h2 className="text-base font-bold text-white">Top Performing Live Content</h2>
          {publishedPosts.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center space-y-2">
              <p className="text-xs text-slate-400">No live content yet. Your published posts will be ranked here by engagement.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {publishedPosts.map((post, idx) => (
                <div key={post.id} className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      Rank #{idx + 1} • {post.platforms[0]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 line-clamp-2">{post.content}</p>
                  <div className="flex items-center gap-4 text-[10px] text-slate-400 pt-1.5 border-t border-white/5">
                    <span>👀 {post.analytics?.impressions || 0} Views</span>
                    <span>❤️ {post.analytics?.likes || 0} Likes</span>
                    <span>🔗 {post.analytics?.clicks || 0} Clicks</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
