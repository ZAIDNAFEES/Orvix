import React, { useState, useEffect } from 'react';
import { apiFetch, setStoredSessionToken } from '../lib/api';
import {
  Youtube,
  LogOut,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Video,
  ExternalLink,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Tag,
  Folder,
  Eye,
  X
} from 'lucide-react';

export interface YouTubeChannel {
  id: string;
  title: string;
  thumbnail: string;
  subscriberCount: string;
}

export type ConnectionState = 'Not Connected' | 'Connecting...' | 'Connected' | 'Publishing...' | 'Uploaded';

export const YouTubeCard: React.FC = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('Not Connected');
  const [channel, setChannel] = useState<YouTubeChannel | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form fields
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [privacyStatus, setPrivacyStatus] = useState<'public' | 'unlisted' | 'private'>('public');
  const [categoryId, setCategoryId] = useState('22');

  // Upload result
  const [publishedVideo, setPublishedVideo] = useState<{
    videoId: string;
    videoUrl: string;
    title: string;
    publishedAt: string;
  } | null>(null);

  // Check account status on mount
  useEffect(() => {
    checkAccountStatus();
  }, []);

  // Listen for OAuth messages from callback window via postMessage, BroadcastChannel, and localStorage
  useEffect(() => {
    const handleSuccess = () => {
      setErrorMessage(null);
      checkAccountStatus();
    };

    const handleError = (errorMsg?: string) => {
      setConnectionState('Not Connected');
      setErrorMessage(errorMsg || 'Failed to authorize YouTube account.');
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'YOUTUBE_AUTH_SUCCESS') {
        handleSuccess();
      } else if (event.data?.type === 'YOUTUBE_AUTH_ERROR') {
        handleError(event.data.error);
      }
    };

    window.addEventListener('message', handleMessage);

    // BroadcastChannel listener
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('youtube_oauth');
        bc.onmessage = (event) => {
          if (event.data?.type === 'YOUTUBE_AUTH_SUCCESS') {
            handleSuccess();
          } else if (event.data?.type === 'YOUTUBE_AUTH_ERROR') {
            handleError(event.data.error);
          }
        };
      } catch (e) {
        console.error('BroadcastChannel error:', e);
      }
    }

    // LocalStorage listener
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'youtube_oauth_signal' && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed.type === 'YOUTUBE_AUTH_SUCCESS') {
            handleSuccess();
          } else if (parsed.type === 'YOUTUBE_AUTH_ERROR') {
            handleError(parsed.error);
          }
        } catch (e) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorage);
      if (bc) bc.close();
    };
  }, []);

  const checkAccountStatusSilent = async (): Promise<boolean> => {
    try {
      const res = await apiFetch('/api/youtube/account', {
        headers: { 'Accept': 'application/json' },
      });
      const sessionHeader = res.headers.get('X-Session-Token');
      if (sessionHeader) setStoredSessionToken(sessionHeader);

      const data = await res.json();
      if (data.connected && data.channel) {
        setChannel(data.channel);
        setConnectionState('Connected');
        setErrorMessage(null);
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const checkAccountStatus = async () => {
    try {
      const res = await apiFetch('/api/youtube/account', {
        headers: { 'Accept': 'application/json' },
      });
      const sessionHeader = res.headers.get('X-Session-Token');
      if (sessionHeader) setStoredSessionToken(sessionHeader);

      const data = await res.json();

      if (data.connected && data.channel) {
        setChannel(data.channel);
        setConnectionState('Connected');
        setErrorMessage(null);
      } else {
        setChannel(null);
        setConnectionState('Not Connected');
        if (data.error) {
          setErrorMessage(data.message || data.error);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch YouTube account status:', err);
      setConnectionState('Not Connected');
    }
  };

  const handleConnect = async () => {
    setErrorMessage(null);
    setConnectionState('Connecting...');

    try {
      const res = await apiFetch('/api/auth/youtube/connect');
      const data = await res.json();

      if (!res.ok || !data.url) {
        throw new Error(data.message || 'Failed to generate YouTube authorization URL.');
      }

      // Open OAuth popup window directly
      const popup = window.open(
        data.url,
        'youtube_oauth',
        'width=600,height=750,status=no,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        setConnectionState('Not Connected');
        setErrorMessage('Popup blocked by browser. Please allow popups for this site and try again.');
        return;
      }

      // Monitor popup close and poll account status
      let attempts = 0;
      const timer = setInterval(async () => {
        attempts++;
        const connected = await checkAccountStatusSilent();

        if (connected) {
          clearInterval(timer);
          try { popup.close(); } catch (e) {}
          return;
        }

        if (popup.closed || attempts > 120) { // Timeout after ~2 mins
          clearInterval(timer);
          checkAccountStatus();
        }
      }, 1000);
    } catch (err: any) {
      console.error('Error initiating OAuth:', err);
      setConnectionState('Not Connected');
      setErrorMessage(err.message || 'Unable to connect to Google OAuth server.');
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect your YouTube account?')) return;

    try {
      const res = await apiFetch('/api/youtube/disconnect', { method: 'POST' });
      await res.json();
      setStoredSessionToken(null);
      setChannel(null);
      setConnectionState('Not Connected');
      setPublishedVideo(null);
      setErrorMessage(null);
    } catch (err: any) {
      console.error('Failed to disconnect YouTube account:', err);
      setErrorMessage('Failed to disconnect. Please try again.');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!videoFile) {
      setErrorMessage('Please select a video file to upload.');
      return;
    }

    if (!title.trim()) {
      setErrorMessage('Please enter a title for your video.');
      return;
    }

    setErrorMessage(null);
    setConnectionState('Publishing...');

    try {
      const formData = new FormData();
      formData.append('video', videoFile);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('tags', tags.trim());
      formData.append('privacyStatus', privacyStatus);
      formData.append('categoryId', categoryId);

      const res = await apiFetch('/api/youtube/upload', {
        method: 'POST',
        body: formData,
      });

      const sessionHeader = res.headers.get('X-Session-Token');
      if (sessionHeader) setStoredSessionToken(sessionHeader);

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.error === 'expired_token' || data.error === 'missing_refresh_token' || data.error === 'invalid_grant') {
          setConnectionState('Not Connected');
          setChannel(null);
        } else {
          setConnectionState('Connected');
        }
        throw new Error(data.message || data.error || 'Failed to upload video to YouTube.');
      }

      setPublishedVideo({
        videoId: data.videoId,
        videoUrl: data.videoUrl,
        title: data.title,
        publishedAt: data.publishedAt,
      });

      setConnectionState('Uploaded');
      // Reset form
      setVideoFile(null);
      setTitle('');
      setDescription('');
      setTags('');
    } catch (err: any) {
      console.error('Error publishing video:', err);
      if (connectionState === 'Publishing...') {
        setConnectionState('Connected');
      }
      setErrorMessage(err.message || 'An error occurred while uploading the video to YouTube.');
    }
  };

  const formatSubscriberCount = (countStr: string) => {
    const count = parseInt(countStr, 10);
    if (isNaN(count)) return countStr;
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-[#121218] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all">
      
      {/* Decorative Glow */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-red-600/30 shrink-0">
            <Youtube className="w-7 h-7 fill-white stroke-none" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
              YouTube
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Google OAuth 2.0 & YouTube Data API v3
            </p>
          </div>
        </div>

        {/* Dynamic Status Badge */}
        <div className="shrink-0">
          {connectionState === 'Not Connected' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              Not Connected
            </span>
          )}
          {connectionState === 'Connecting...' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              Connecting...
            </span>
          )}
          {connectionState === 'Connected' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Connected
            </span>
          )}
          {connectionState === 'Publishing...' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              Publishing...
            </span>
          )}
          {connectionState === 'Uploaded' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Uploaded
            </span>
          )}
        </div>
      </div>

      {/* Error Message Banner */}
      {errorMessage && (
        <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">
            <span className="font-bold text-rose-200 block mb-0.5">Error Occurred</span>
            {errorMessage}
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STATE 1: NOT CONNECTED */}
      {connectionState === 'Not Connected' && (
        <div className="mt-8 text-center space-y-6 py-6">
          <div className="w-16 h-16 rounded-3xl bg-red-600/10 border border-red-500/20 text-red-500 mx-auto flex items-center justify-center shadow-inner">
            <Youtube className="w-8 h-8 fill-current" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-lg font-bold text-white">Connect YouTube Account</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Authorize YouTube Data API v3 to publish video content directly to your YouTube channel with full metadata control.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={handleConnect}
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-500 hover:brightness-110 active:scale-95 text-white font-extrabold text-sm shadow-xl shadow-red-600/30 flex items-center justify-center gap-2.5 mx-auto transition-all"
            >
              <Youtube className="w-5 h-5 fill-white stroke-none" />
              <span>Connect YouTube Account</span>
            </button>
          </div>

          <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-6 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Official OAuth 2.0</span>
            <span className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-amber-400" /> Direct Video Upload</span>
          </div>
        </div>
      )}

      {/* STATE 2: CONNECTING... */}
      {connectionState === 'Connecting...' && (
        <div className="mt-8 text-center space-y-6 py-10">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto flex items-center justify-center animate-pulse">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-lg font-bold text-white">Connecting to Google...</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Google OAuth popup window opened. Complete authentication and accept YouTube permissions to proceed.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={handleConnect}
              className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-xs inline-flex items-center gap-2 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-open OAuth Window
            </button>
          </div>
        </div>
      )}

      {/* STATE 3 & 4 & 5: CONNECTED / PUBLISHING / UPLOADED */}
      {(connectionState === 'Connected' || connectionState === 'Publishing...' || connectionState === 'Uploaded') && channel && (
        <div className="mt-6 space-y-6">
          
          {/* Channel Card Header */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {channel.thumbnail ? (
                <img
                  src={channel.thumbnail}
                  alt={channel.title}
                  className="w-12 h-12 rounded-full object-cover border-2 border-red-500/40 shadow-md shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center text-white font-bold text-lg shrink-0">
                  {channel.title.substring(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white truncate">
                  {channel.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                  <span>{formatSubscriberCount(channel.subscriberCount)} subscribers</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-emerald-400 font-semibold">Active Session</span>
                </p>
              </div>
            </div>

            <button
              onClick={handleDisconnect}
              disabled={connectionState === 'Publishing...'}
              className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 border border-rose-500/20 text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              title="Disconnect YouTube Account"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Disconnect</span>
            </button>
          </div>

          {/* STATE 5: UPLOADED SUCCESS VIEW */}
          {connectionState === 'Uploaded' && publishedVideo && (
            <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-4 animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Video Uploaded & Published!</h3>
                  <p className="text-xs text-emerald-300/80 mt-0.5">Your video is live on YouTube Data API.</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-black/40 border border-emerald-500/20 space-y-2">
                <p className="text-xs font-bold text-white truncate">{publishedVideo.title}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Video ID: <code className="text-emerald-400">{publishedVideo.videoId}</code></span>
                  <span>Published: {new Date(publishedVideo.publishedAt).toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={publishedVideo.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Watch on YouTube</span>
                </a>

                <button
                  onClick={() => {
                    setPublishedVideo(null);
                    setConnectionState('Connected');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors"
                >
                  Publish Another Video
                </button>
              </div>
            </div>
          )}

          {/* STATE 4: PUBLISHING PROGRESS VIEW */}
          {connectionState === 'Publishing...' && (
            <div className="p-8 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-center space-y-4 animate-in fade-in duration-200">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 text-indigo-400 mx-auto flex items-center justify-center">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-white">Publishing Video to YouTube...</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Uploading video binary stream via YouTube Data API v3 multipart upload. Please keep this tab open.
                </p>
              </div>
            </div>
          )}

          {/* STATE 3: CONNECTED - UPLOAD FORM */}
          {connectionState === 'Connected' && (
            <form onSubmit={handleUploadSubmit} className="space-y-5 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-red-500" /> Upload & Publish New Video
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">Max 500MB</span>
              </div>

              {/* Video File Picker */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Video File <span className="text-red-400">*</span>
                </label>
                <div
                  className={`p-5 rounded-2xl border-2 border-dashed transition-all text-center cursor-pointer ${
                    videoFile
                      ? 'bg-red-500/10 border-red-500/40 text-white'
                      : 'bg-white/[0.02] border-white/10 hover:border-white/20 text-slate-400'
                  }`}
                  onClick={() => document.getElementById('youtube-video-input')?.click()}
                >
                  <input
                    id="youtube-video-input"
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        setVideoFile(file);
                        if (!title) {
                          const baseName = file.name.replace(/\.[^/.]+$/, "");
                          setTitle(baseName);
                        }
                      }
                    }}
                  />
                  {videoFile ? (
                    <div className="flex items-center justify-center gap-3">
                      <Video className="w-5 h-5 text-red-400" />
                      <div className="text-left">
                        <p className="text-xs font-bold text-white truncate max-w-xs">{videoFile.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {(videoFile.size / (1024 * 1024)).toFixed(2)} MB • {videoFile.type || 'video'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <UploadCloud className="w-8 h-8 text-slate-500 mx-auto" />
                      <div>
                        <p className="text-xs font-bold text-slate-200">Click to select video file</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">MP4, MOV, WEBM, MKV up to 500MB</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Title Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Video Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Building an AI Application with Google Gemini"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>

              {/* Description Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">Description</label>
                <textarea
                  rows={3}
                  placeholder="Enter detailed video description, links, and chapter notes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-red-500 transition-colors resize-none"
                />
              </div>

              {/* Metadata Grid: Tags, Category, Privacy */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Tags */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-300 flex items-center gap-1">
                    <Tag className="w-3 h-3 text-slate-400" /> Tags
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. tech, coding, ai"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-red-500 transition-colors"
                  />
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-300 flex items-center gap-1">
                    <Folder className="w-3 h-3 text-slate-400" /> Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#181820] border border-white/10 text-white text-xs focus:outline-none focus:border-red-500 transition-colors"
                  >
                    <option value="22">People & Blogs</option>
                    <option value="28">Science & Technology</option>
                    <option value="20">Gaming</option>
                    <option value="24">Entertainment</option>
                    <option value="27">Education</option>
                    <option value="10">Music</option>
                    <option value="17">Sports</option>
                  </select>
                </div>

                {/* Privacy Status */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-300 flex items-center gap-1">
                    <Eye className="w-3 h-3 text-slate-400" /> Privacy
                  </label>
                  <select
                    value={privacyStatus}
                    onChange={(e) => setPrivacyStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#181820] border border-white/10 text-white text-xs focus:outline-none focus:border-red-500 transition-colors"
                  >
                    <option value="public">Public</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={!videoFile || !title.trim()}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-500 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-red-600/30 flex items-center justify-center gap-2 transition-all"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Publish Video to YouTube</span>
                </button>
              </div>
            </form>
          )}

        </div>
      )}

    </div>
  );
};
