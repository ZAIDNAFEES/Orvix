import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import { MediaAsset } from '../types';
import { 
  UploadCloud, 
  Grid, 
  List as ListIcon, 
  Search, 
  Trash2, 
  Copy, 
  Check, 
  ExternalLink, 
  Play, 
  Image as ImageIcon, 
  Film, 
  FileCode, 
  Filter, 
  X, 
  AlertCircle, 
  RefreshCw, 
  CheckCircle2, 
  Info, 
  Sparkles,
  Download,
  Folder,
  Layers,
  Clock,
  HardDrive
} from 'lucide-react';

interface UploadProgressItem {
  id: string;
  file: File;
  progress: number;
  status: 'uploading' | 'success' | 'error' | 'cancelled';
  errorMessage?: string;
  startTime: number;
  estimatedRemainingSec?: number;
}

export const MediaLibraryView: React.FC = () => {
  const { mediaAssets, uploadMediaFiles, deleteMediaAsset, addNotification } = useApp();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video' | 'raw'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'size' | 'name'>('newest');

  // Cloudinary Config status state
  const [cldStatus, setCldStatus] = useState<{ configured: boolean; cloudName?: string; message?: string }>({
    configured: true,
  });

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Preview Modal state
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);

  // Delete Confirmation Modal state
  const [assetToDelete, setAssetToDelete] = useState<MediaAsset | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  // Drag and Drop & Clipboard state
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Upload items progress state
  const [uploadItems, setUploadItems] = useState<UploadProgressItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Check Cloudinary Status on mount
  useEffect(() => {
    apiFetch('/api/media/status')
      .then((res) => res.json())
      .then((data) => setCldStatus(data))
      .catch((err) => console.warn('Media status check error:', err));
  }, []);

  // Handle Clipboard Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files.length > 0) {
        const files = Array.from(e.clipboardData.files);
        handleStartFilesUpload(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [mediaAssets]);

  // Duplicate Check & File Validation
  const validateFiles = (files: File[]): File[] => {
    const allowedExtensions = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'mp4', 'mov', 'webm'];
    const valid: File[] = [];

    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExtensions.includes(ext)) {
        addNotification('warning', 'Unsupported File', `"${file.name}" is not a supported image/video format.`);
        continue;
      }

      // Check duplicate against existing mediaAssets
      const isDuplicate = mediaAssets.some(
        (m) => m.originalName === file.name || m.fileName === file.name
      );
      if (isDuplicate) {
        addNotification('warning', 'Duplicate Ignored', `"${file.name}" is already uploaded in your media library.`);
        continue;
      }

      valid.push(file);
    }

    return valid;
  };

  // Process File Uploads with Progress simulation & Real Cloudinary Stream
  const handleStartFilesUpload = async (files: File[]) => {
    const validated = validateFiles(files);
    if (validated.length === 0) return;

    // Create progress tracker items
    const newItems: UploadProgressItem[] = validated.map((file) => ({
      id: `up_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      file,
      progress: 5,
      status: 'uploading',
      startTime: Date.now(),
      estimatedRemainingSec: Math.ceil(file.size / (100 * 1024)), // approx estimate
    }));

    setUploadItems((prev) => [...newItems, ...prev]);

    // Simulate progress updates while backend uploads to Cloudinary
    const interval = setInterval(() => {
      setUploadItems((prev) =>
        prev.map((item) => {
          if (item.status === 'uploading' && item.progress < 90) {
            const nextProg = item.progress + Math.floor(Math.random() * 15) + 5;
            const elapsed = (Date.now() - item.startTime) / 1000;
            const remaining = Math.max(1, Math.ceil((elapsed / (nextProg / 100)) - elapsed));
            return {
              ...item,
              progress: Math.min(nextProg, 90),
              estimatedRemainingSec: remaining,
            };
          }
          return item;
        })
      );
    }, 300);

    try {
      const results = await uploadMediaFiles(validated);

      clearInterval(interval);
      setUploadItems((prev) =>
        prev.map((item) => {
          if (newItems.some((n) => n.id === item.id)) {
            return { ...item, progress: 100, status: 'success', estimatedRemainingSec: 0 };
          }
          return item;
        })
      );

      // Auto clear successful items after 4s
      setTimeout(() => {
        setUploadItems((prev) => prev.filter((i) => i.status !== 'success'));
      }, 4000);
    } catch (err: any) {
      clearInterval(interval);
      setUploadItems((prev) =>
        prev.map((item) => {
          if (newItems.some((n) => n.id === item.id)) {
            return {
              ...item,
              status: 'error',
              errorMessage: err.message || 'Cloudinary upload failed',
            };
          }
          return item;
        })
      );
    }
  };

  const handleRetryUpload = (item: UploadProgressItem) => {
    setUploadItems((prev) => prev.filter((i) => i.id !== item.id));
    handleStartFilesUpload([item.file]);
  };

  const handleCancelUpload = (itemId: string) => {
    setUploadItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, status: 'cancelled' } : i))
    );
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleStartFilesUpload(Array.from(e.dataTransfer.files));
    }
  };

  // Filter and Sort logic
  const filteredAssets = mediaAssets
    .filter((asset) => {
      // Type filter
      if (filterType !== 'all') {
        if (filterType === 'image' && asset.resourceType !== 'image') return false;
        if (filterType === 'video' && asset.resourceType !== 'video') return false;
        if (filterType === 'raw' && asset.resourceType !== 'raw') return false;
      }
      // Search term
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const nameMatch = (asset.originalName || asset.fileName || '').toLowerCase().includes(term);
        const formatMatch = (asset.format || '').toLowerCase().includes(term);
        const publicIdMatch = (asset.cloudinaryPublicId || '').toLowerCase().includes(term);
        return nameMatch || formatMatch || publicIdMatch;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      if (sortBy === 'oldest') return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
      if (sortBy === 'size') return (b.size || b.fileSize || 0) - (a.size || a.fileSize || 0);
      if (sortBy === 'name') return (a.originalName || a.fileName || '').localeCompare(b.originalName || b.fileName || '');
      return 0;
    });

  // Copy URL helper
  const copyUrlToClipboard = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    addNotification('info', 'URL Copied', 'Cloudinary secure link copied to clipboard.');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Multi-select actions
  const toggleSelectAsset = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredAssets.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAssets.map((a) => a.id));
    }
  };

  const handleBulkDelete = async () => {
    for (const id of selectedIds) {
      const asset = mediaAssets.find((a) => a.id === id);
      if (asset) {
        await deleteMediaAsset(asset);
      }
    }
    setSelectedIds([]);
    setBulkDeleteConfirm(false);
  };

  // Format file size helper
  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Cloudinary Media Library</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Cloud Storage Engine
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Production-grade Cloudinary uploads with responsive transformations, video processing, and Firestore metadata tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept="image/*,video/*,.svg"
            onChange={(e) => {
              if (e.target.files) handleStartFilesUpload(Array.from(e.target.files));
            }}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all hover:scale-105"
          >
            <UploadCloud className="w-4 h-4" /> Upload New Media
          </button>
        </div>
      </div>

      {/* Cloudinary Configuration Info Banner */}
      {!cldStatus.configured && (
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 leading-relaxed space-y-2 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-amber-300">Cloudinary API Credentials Required</p>
            <p className="text-slate-300">
              To complete live uploads to Cloudinary, set <code className="text-indigo-300 font-mono">CLOUDINARY_CLOUD_NAME</code>, <code className="text-indigo-300 font-mono">CLOUDINARY_API_KEY</code>, and <code className="text-indigo-300 font-mono">CLOUDINARY_API_SECRET</code> in AI Studio Settings -&gt; Secrets.
            </p>
          </div>
        </div>
      )}

      {/* Main Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`p-8 rounded-3xl border-2 border-dashed transition-all cursor-pointer text-center space-y-3 relative overflow-hidden group ${
          isDragging
            ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
            : 'border-white/10 bg-[#141416] hover:border-indigo-500/40 hover:bg-[#16181f]'
        }`}
      >
        <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
          <UploadCloud className="w-7 h-7" />
        </div>

        <div>
          <h3 className="text-sm font-bold text-white">
            Drag & Drop media here, click to browse, or paste from clipboard (Ctrl+V)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Supports PNG, JPG, WEBP, GIF, SVG, MP4, MOV, WEBM (up to 100MB per file)
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500 pt-2">
          <span className="flex items-center gap-1"><Sparkles className="w-3 h-3 text-indigo-400" /> Auto Image Compression</span>
          <span className="flex items-center gap-1"><Film className="w-3 h-3 text-indigo-400" /> Video Frame Extraction</span>
          <span className="flex items-center gap-1"><HardDrive className="w-3 h-3 text-indigo-400" /> Firestore Metadata</span>
        </div>
      </div>

      {/* Active Uploads Progress Bar List */}
      {uploadItems.length > 0 && (
        <div className="space-y-3 p-5 rounded-3xl bg-[#141416] border border-white/10 shadow-lg">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
            <span>Uploading to Cloudinary ({uploadItems.filter((i) => i.status === 'uploading').length} active)</span>
            <button
              onClick={() => setUploadItems([])}
              className="text-[10px] text-slate-400 hover:text-white"
            >
              Clear Completed
            </button>
          </h3>

          <div className="space-y-2.5">
            {uploadItems.map((item) => (
              <div key={item.id} className="p-3 rounded-2xl bg-white/5 border border-white/5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 truncate pr-2">
                    {item.file.type.startsWith('video/') ? (
                      <Film className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-indigo-400 shrink-0" />
                    )}
                    <span className="font-semibold text-white truncate">{item.file.name}</span>
                    <span className="text-[10px] text-slate-400">({formatBytes(item.file.size)})</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.status === 'uploading' && (
                      <span className="text-[10px] text-indigo-400 font-mono">{item.progress}%</span>
                    )}
                    {item.status === 'success' && (
                      <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
                      </span>
                    )}
                    {item.status === 'error' && (
                      <button
                        onClick={() => handleRetryUpload(item)}
                        className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 text-[10px] font-bold hover:bg-rose-500/30 flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" /> Retry
                      </button>
                    )}
                    {item.status === 'uploading' && (
                      <button
                        onClick={() => handleCancelUpload(item.id)}
                        className="text-slate-400 hover:text-rose-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar line */}
                {item.status === 'uploading' && (
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>Estimating upload speed...</span>
                      <span>~{item.estimatedRemainingSec || 1}s remaining</span>
                    </div>
                  </div>
                )}

                {item.errorMessage && (
                  <p className="text-[10px] text-rose-400 leading-tight">{item.errorMessage}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter, Search & Controls Bar */}
      <div className="p-4 rounded-3xl bg-[#141416] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search files or formats..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Chips & View Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between md:justify-end w-full md:w-auto gap-3">
          {/* Type Filters */}
          <div className="flex items-center p-1 rounded-2xl bg-white/5 border border-white/5 text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
                filterType === 'all' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({mediaAssets.length})
            </button>
            <button
              onClick={() => setFilterType('image')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
                filterType === 'image' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Images
            </button>
            <button
              onClick={() => setFilterType('video')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
                filterType === 'video' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Videos
            </button>
          </div>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-200 focus:outline-none"
          >
            <option value="newest" className="bg-[#141416]">Newest First</option>
            <option value="oldest" className="bg-[#141416]">Oldest First</option>
            <option value="size" className="bg-[#141416]">File Size</option>
            <option value="name" className="bg-[#141416]">File Name</option>
          </select>

          {/* View Mode */}
          <div className="flex items-center p-1 rounded-2xl bg-white/5 border border-white/5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-xl transition-all ${
                viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-xl transition-all ${
                viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="List View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-select Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-4 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={selectedIds.length === filteredAssets.length}
              onChange={handleSelectAll}
              className="rounded accent-indigo-500"
            />
            <span className="font-bold text-white">{selectedIds.length} Asset(s) Selected</span>
          </div>

          <button
            onClick={() => setBulkDeleteConfirm(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedIds.length})
          </button>
        </div>
      )}

      {/* Media Asset List or Grid */}
      {filteredAssets.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#141416] border border-dashed border-white/10 text-center space-y-3">
          <ImageIcon className="w-12 h-12 text-slate-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">No Media Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            {searchTerm
              ? `No media items matching "${searchTerm}". Try resetting search or filters.`
              : 'Upload images or videos above to populate your production Cloudinary media library.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredAssets.map((asset) => {
            const isSelected = selectedIds.includes(asset.id);
            const isVideo = asset.resourceType === 'video';

            return (
              <div
                key={asset.id}
                className={`group rounded-2xl bg-[#141416] border transition-all overflow-hidden relative flex flex-col justify-between ${
                  isSelected
                    ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-950/20'
                    : 'border-white/5 hover:border-white/20'
                }`}
              >
                {/* Checkbox */}
                <div className="absolute top-2 left-2 z-10">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectAsset(asset.id)}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer shadow-md"
                  />
                </div>

                {/* Format Badge */}
                <div className="absolute top-2 right-2 z-10">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider bg-black/70 backdrop-blur-md text-white border border-white/10">
                    {asset.format || (isVideo ? 'MP4' : 'IMG')}
                  </span>
                </div>

                {/* Thumbnail Container */}
                <div
                  onClick={() => setPreviewAsset(asset)}
                  className="aspect-square w-full bg-slate-900/50 relative overflow-hidden cursor-pointer flex items-center justify-center group-hover:opacity-90"
                >
                  <img
                    src={asset.thumbnailUrl || asset.secureUrl}
                    alt={asset.originalName || 'Cloudinary Media'}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {isVideo && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Meta & Actions */}
                <div className="p-3 space-y-1.5 border-t border-white/5">
                  <p className="text-xs font-bold text-white truncate" title={asset.originalName || asset.fileName}>
                    {asset.originalName || asset.fileName || 'Cloudinary Asset'}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{formatBytes(asset.size || asset.fileSize || 0)}</span>
                    <span>{asset.width && asset.height ? `${asset.width}x${asset.height}` : ''}</span>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-2 flex items-center justify-between border-t border-white/5 gap-1">
                    <button
                      onClick={() => copyUrlToClipboard(asset.secureUrl, asset.id)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-indigo-400 transition-colors"
                      title="Copy Cloudinary URL"
                    >
                      {copiedId === asset.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>

                    <a
                      href={asset.secureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                      title="Open Original"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      onClick={() => setAssetToDelete(asset)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition-colors"
                      title="Delete Asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="rounded-3xl bg-[#141416] border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-white/5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-white/5">
                <tr>
                  <th className="p-4 w-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filteredAssets.length}
                      onChange={handleSelectAll}
                      className="rounded accent-indigo-500"
                    />
                  </th>
                  <th className="p-4">Media Asset</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Dimensions</th>
                  <th className="p-4">Size</th>
                  <th className="p-4">Uploaded</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredAssets.map((asset) => {
                  const isSelected = selectedIds.includes(asset.id);
                  return (
                    <tr key={asset.id} className={`hover:bg-white/5 transition-colors ${isSelected ? 'bg-indigo-950/20' : ''}`}>
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectAsset(asset.id)}
                          className="rounded accent-indigo-500"
                        />
                      </td>
                      <td className="p-4 flex items-center gap-3">
                        <img
                          src={asset.thumbnailUrl || asset.secureUrl}
                          alt=""
                          className="w-10 h-10 rounded-xl object-cover bg-slate-900 border border-white/10 shrink-0"
                        />
                        <div className="truncate max-w-xs">
                          <p className="font-bold text-white truncate">{asset.originalName || asset.fileName}</p>
                          <p className="text-[10px] text-slate-500 font-mono truncate">{asset.cloudinaryPublicId}</p>
                        </div>
                      </td>
                      <td className="p-4 uppercase font-bold text-[10px]">
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300">
                          {asset.format || asset.resourceType}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-[11px]">
                        {asset.width && asset.height ? `${asset.width} x ${asset.height}` : 'N/A'}
                      </td>
                      <td className="p-4 font-mono text-[11px]">{formatBytes(asset.size || asset.fileSize || 0)}</td>
                      <td className="p-4 text-slate-400">{new Date(asset.uploadedAt).toLocaleDateString()}</td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => copyUrlToClipboard(asset.secureUrl, asset.id)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-indigo-400"
                          title="Copy Link"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setPreviewAsset(asset)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
                          title="Preview Details"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setAssetToDelete(asset)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewAsset && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141416] rounded-3xl max-w-3xl w-full p-6 border border-white/10 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2 truncate pr-4">
                <ImageIcon className="w-5 h-5 text-indigo-400 shrink-0" />
                <h3 className="text-base font-bold text-white truncate">
                  {previewAsset.originalName || previewAsset.fileName || 'Cloudinary Media Details'}
                </h3>
              </div>
              <button
                onClick={() => setPreviewAsset(null)}
                className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Media Display */}
            <div className="rounded-2xl bg-black/60 border border-white/5 overflow-hidden max-h-96 flex items-center justify-center p-2">
              {previewAsset.resourceType === 'video' ? (
                <video src={previewAsset.secureUrl} controls className="max-h-80 w-auto rounded-xl" />
              ) : (
                <img
                  src={previewAsset.secureUrl}
                  alt={previewAsset.originalName}
                  className="max-h-80 w-auto object-contain rounded-xl"
                />
              )}
            </div>

            {/* Metadata Fields */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Cloudinary Public ID</span>
                <span className="font-mono text-indigo-300 font-bold truncate block">{previewAsset.cloudinaryPublicId}</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Dimensions</span>
                <span className="font-mono text-white font-bold">{previewAsset.width} x {previewAsset.height} px</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Format & Resource</span>
                <span className="font-mono text-white font-bold uppercase">{previewAsset.format} ({previewAsset.resourceType})</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">File Size</span>
                <span className="font-mono text-white font-bold">{formatBytes(previewAsset.size || previewAsset.fileSize || 0)}</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Uploaded At</span>
                <span className="text-white font-medium">{new Date(previewAsset.uploadedAt).toLocaleString()}</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Folder</span>
                <span className="font-mono text-white font-bold">{previewAsset.folder || 'media_library'}</span>
              </div>
            </div>

            {/* Direct URLs */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Cloudinary CDN Secure URL</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={previewAsset.secureUrl}
                  className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-white/10 bg-white/5 text-indigo-300 focus:outline-none"
                />
                <button
                  onClick={() => copyUrlToClipboard(previewAsset.secureUrl, 'preview_url')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 shrink-0"
                >
                  Copy Link
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <button
                onClick={() => {
                  const asset = previewAsset;
                  setPreviewAsset(null);
                  setAssetToDelete(asset);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500/10 text-rose-400 font-bold text-xs hover:bg-rose-500/20 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete from Cloudinary
              </button>

              <button
                onClick={() => setPreviewAsset(null)}
                className="px-5 py-2.5 rounded-full bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Confirmation Modal */}
      {assetToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141416] rounded-3xl max-w-md w-full p-6 border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <Trash2 className="w-6 h-6" />
              <h3 className="text-base font-bold text-white">Delete Cloudinary Asset?</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This action will permanently delete <strong className="text-white">{assetToDelete.originalName || assetToDelete.fileName}</strong> from Cloudinary storage and remove its metadata record from Firestore.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setAssetToDelete(null)}
                className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 font-bold text-xs hover:bg-white/20"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const asset = assetToDelete;
                  setAssetToDelete(null);
                  await deleteMediaAsset(asset);
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 shadow-lg shadow-rose-600/20"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141416] rounded-3xl max-w-md w-full p-6 border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <Trash2 className="w-6 h-6" />
              <h3 className="text-base font-bold text-white">Delete {selectedIds.length} Assets?</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to delete all {selectedIds.length} selected assets from Cloudinary and Firestore? This operation cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setBulkDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 font-bold text-xs hover:bg-white/20"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 shadow-lg shadow-rose-600/20"
              >
                Yes, Bulk Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
