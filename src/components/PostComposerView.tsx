import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { PublishJob, PostTemplate, PostVersion } from '../types';
import { db } from '../lib/firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { ConfirmationModal } from './ConfirmationModal';
import { VersionHistoryModal } from './VersionHistoryModal';
import { HashtagCollectionsModal } from './HashtagCollectionsModal';
import { 
  Upload, 
  X, 
  Send, 
  Loader2, 
  Plus, 
  ArrowLeft, 
  ArrowRight, 
  Image as ImageIcon,
  Video as VideoIcon,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  FileText,
  Copy,
  Edit3,
  Trash2,
  Eye,
  History,
  Hash
} from 'lucide-react';
import { PostPreviewPanel } from './PostPreviewPanel';
import { MediaEditorModal } from './MediaEditorModal';

export const PostComposerView: React.FC = () => {
  const { 
    createPost, 
    publishPostNow, 
    uploadMediaFiles, 
    addNotification,
    setActiveView,
    templates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    duplicateTemplate,
    savePostVersion
  } = useApp();
  const { currentUser } = useAuth();

  // Form State
  const [content, setContent] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);

  // Modals state
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState(false);
  const [showHashtagModal, setShowHashtagModal] = useState(false);

  // Auto-Save Draft State
  const [draftStatus, setDraftStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [showMobilePreviewModal, setShowMobilePreviewModal] = useState(false);

  const [editingMediaIndex, setEditingMediaIndex] = useState<number | null>(null);

  const handleSaveEditedMedia = (editedUrl: string) => {
    if (editingMediaIndex !== null) {
      const updated = [...mediaUrls];
      updated[editingMediaIndex] = editedUrl;
      setMediaUrls(updated);
      setEditingMediaIndex(null);
      addNotification('success', 'Asset Edited', 'Media asset updated successfully.');
    }
  };

  // 5-Second Countdown & Undo State
  const [undoCountdown, setUndoCountdown] = useState<number | null>(null);
  const [pendingPublishData, setPendingPublishData] = useState<{
    newPost: any;
  } | null>(null);

  // UI / Upload / Publish State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressMsg, setUploadProgressMsg] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [draggedMediaIndex, setDraggedMediaIndex] = useState<number | null>(null);

  // Templates Modal State
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [templateMode, setTemplateMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingTemplate, setEditingTemplate] = useState<PostTemplate | null>(null);
  const [templateTitle, setTemplateTitle] = useState('');
  const [templateCaption, setTemplateCaption] = useState('');
  const [templateHashtags, setTemplateHashtags] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Template Handlers
  const openCreateTemplateModal = () => {
    if (templates.length >= 10) {
      addNotification('warning', 'Template Limit Reached', 'Free tier is limited to maximum 10 templates.');
      return;
    }
    setEditingTemplate(null);
    setTemplateTitle('');
    setTemplateCaption(content.trim().length > 0 ? content : '');
    setTemplateHashtags('');
    setTemplateMode('create');
  };

  const openEditTemplateModal = (tpl: PostTemplate) => {
    setEditingTemplate(tpl);
    setTemplateTitle(tpl.title);
    setTemplateCaption(tpl.caption);
    setTemplateHashtags(tpl.hashtags || '');
    setTemplateMode('edit');
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateTitle.trim()) {
      addNotification('warning', 'Title Required', 'Please provide a title for the template.');
      return;
    }

    setIsSavingTemplate(true);
    try {
      if (templateMode === 'create') {
        await createTemplate({
          title: templateTitle,
          caption: templateCaption,
          hashtags: templateHashtags,
        });
      } else if (templateMode === 'edit' && editingTemplate) {
        await updateTemplate(editingTemplate.templateId, {
          title: templateTitle,
          caption: templateCaption,
          hashtags: templateHashtags,
        });
      }
      setTemplateMode('list');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleUseTemplate = (tpl: PostTemplate) => {
    let text = tpl.caption || '';
    if (tpl.hashtags && tpl.hashtags.trim()) {
      const hashtagsClean = tpl.hashtags.trim();
      if (text) {
        text = `${text}\n\n${hashtagsClean}`;
      } else {
        text = hashtagsClean;
      }
    }
    setContent(text);
    setShowTemplatesModal(false);
    addNotification('success', 'Template Applied', `Applied "${tpl.title}" to post.`);
  };

  const handleDeleteTemplate = async (templateId: string, title: string) => {
    if (window.confirm(`Delete template "${title}"?`)) {
      await deleteTemplate(templateId);
    }
  };

  // Draft Auto-Save Reference
  const isInitialLoadRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  const draftDocId = `autodraft_${currentUser?.uid || 'guest'}`;

  // Auto-expand textarea on content change
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.max(140, textareaRef.current.scrollHeight)}px`;
    }
  }, [content]);

  // Load Auto-Draft from Firestore on mount
  useEffect(() => {
    let isMounted = true;
    const loadDraftFromFirestore = async () => {
      try {
        const snap = await getDoc(doc(db, 'drafts', draftDocId));
        if (snap.exists() && isMounted) {
          const data = snap.data();
          if (data) {
            if (data.content) setContent(data.content);
            if (Array.isArray(data.mediaUrls) && data.mediaUrls.length > 0) setMediaUrls(data.mediaUrls);
            if (data.content || (data.mediaUrls && data.mediaUrls.length > 0)) {
              setDraftStatus('saved');
              if (data.updatedAt) {
                setDraftSavedAt(new Date(data.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
              }
            }
          }
        }
      } catch (err) {
        console.warn('Draft load note:', err);
      } finally {
        if (isMounted) isInitialLoadRef.current = false;
      }
    };

    loadDraftFromFirestore();
    return () => { isMounted = false; };
  }, []);

  // Debounced Auto-Save Draft to Firestore (every 3 seconds)
  useEffect(() => {
    if (isInitialLoadRef.current) return;

    if (!content.trim() && mediaUrls.length === 0) {
      setDraftStatus('idle');
      setDraftSavedAt(null);
      deleteDoc(doc(db, 'drafts', draftDocId)).catch(() => {});
      return;
    }

    setDraftStatus('saving');

    const timer = setTimeout(async () => {
      try {
        const nowIso = new Date().toISOString();
        await setDoc(doc(db, 'drafts', draftDocId), {
          id: draftDocId,
          userId: currentUser?.uid || 'guest',
          content,
          mediaUrls,
          updatedAt: nowIso
        }, { merge: true });

        savePostVersion(draftDocId, { content, mediaUrls }).catch(() => {});

        setDraftStatus('saved');
        setDraftSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        console.warn('Draft save note:', err);
        setDraftStatus('idle');
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [content, mediaUrls, currentUser]);

  // Confirm Discard Draft Handler
  const handleConfirmDiscardDraft = async () => {
    setIsDiscarding(true);
    try {
      await deleteDoc(doc(db, 'drafts', draftDocId)).catch(() => {});
      setContent('');
      setMediaUrls([]);
      setDraftStatus('idle');
      setDraftSavedAt(null);
      setShowDiscardModal(false);
      addNotification('info', 'Draft Discarded', 'Your draft has been cleared.');
    } catch (err) {
      addNotification('error', 'Discard Failed', 'Failed to discard draft.');
    } finally {
      setIsDiscarding(false);
    }
  };

  // Restore Version Handler
  const handleRestoreVersion = (version: PostVersion) => {
    if (version.content !== undefined) setContent(version.content);
    if (Array.isArray(version.mediaUrls)) setMediaUrls(version.mediaUrls);
  };

  // Insert Hashtag Group Handler
  const handleInsertHashtags = (tags: string[]) => {
    const formatted = tags.join(' ');
    if (!content.trim()) {
      setContent(formatted);
    } else {
      setContent(`${content.trim()}\n\n${formatted}`);
    }
  };

  // Clipboard Paste Support (Ctrl+V)
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (!e.clipboardData || !e.clipboardData.files || e.clipboardData.files.length === 0) return;

      const pastedFiles = Array.from(e.clipboardData.files).filter(
        file => file.type.startsWith('image/') || file.type.startsWith('video/')
      );

      if (pastedFiles.length > 0) {
        e.preventDefault();
        await handleProcessUpload(pastedFiles);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Process File Upload
  const handleProcessUpload = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setUploadProgressMsg(`Uploading ${files.length} file(s)...`);

    try {
      const uploadedAssets = await uploadMediaFiles(files);
      const newUrls = uploadedAssets.map(a => a.secureUrl || a.fileUrl);
      setMediaUrls(prev => [...prev, ...newUrls]);
      addNotification('success', 'Media Uploaded', `${files.length} file(s) attached.`);
    } catch (err) {
      addNotification('error', 'Upload failed', 'Upload failed. Try again.');
    } finally {
      setIsUploading(false);
      setUploadProgressMsg('');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleProcessUpload(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  // Replace Single Media Slot
  const handleReplaceClick = (index: number) => {
    setReplaceIndex(index);
    replaceFileInputRef.current?.click();
  };

  const handleReplaceFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || replaceIndex === null) return;
    const file = e.target.files[0];
    setIsUploading(true);
    setUploadProgressMsg('Replacing media...');

    try {
      const uploadedAssets = await uploadMediaFiles([file]);
      if (uploadedAssets.length > 0) {
        const newUrl = uploadedAssets[0].secureUrl || uploadedAssets[0].fileUrl;
        setMediaUrls(prev => {
          const copy = [...prev];
          copy[replaceIndex] = newUrl;
          return copy;
        });
      }
    } catch (err) {
      addNotification('error', 'Upload failed', 'Upload failed. Try again.');
    } finally {
      setIsUploading(false);
      setUploadProgressMsg('');
      setReplaceIndex(null);
      e.target.value = '';
    }
  };

  // Media Reordering Handlers
  const handleMoveMedia = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= mediaUrls.length) return;
    setMediaUrls(prev => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const handleRemoveMedia = (index: number) => {
    setMediaUrls(prev => prev.filter((_, i) => i !== index));
  };

  // Trigger Publishing
  const handlePublish = async () => {
    if (!content.trim() && mediaUrls.length === 0) {
      addNotification('warning', 'Empty Post', 'Please enter content or upload media before publishing.');
      return;
    }

    try {
      const newPost = await createPost({
        content,
        mediaUrls,
        status: 'queued',
        createdAt: new Date().toISOString()
      });

      setPendingPublishData({ newPost });
      setUndoCountdown(5);
    } catch (err: any) {
      console.error("Publish preparation error:", err);
      addNotification('error', 'Publishing Error', err.message || 'Failed to prepare post for publishing.');
    }
  };

  // 5-Second Countdown Timer Effect
  useEffect(() => {
    if (undoCountdown === null) return;

    if (undoCountdown > 0) {
      const timer = setTimeout(() => {
        setUndoCountdown(prev => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    }

    if (undoCountdown === 0 && pendingPublishData) {
      executeFinalPublish(pendingPublishData);
    }
  }, [undoCountdown, pendingPublishData]);

  const handleUndoPublish = async () => {
    setUndoCountdown(null);

    if (pendingPublishData?.newPost?.id) {
      await setDoc(doc(db, 'posts', pendingPublishData.newPost.id), {
        status: 'draft',
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(() => {});
    }

    setPendingPublishData(null);
    addNotification('info', 'Publish Cancelled', 'Publishing cancelled. Saved as draft.');
  };

  const executeFinalPublish = async (data: { newPost: any }) => {
    setIsPublishing(true);
    setUndoCountdown(null);

    try {
      const { newPost } = data;

      await setDoc(doc(db, 'posts', newPost.id), {
        status: 'publishing',
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(() => {});

      const jobId = `job_${newPost.id}_${Date.now()}`;
      const jobData = {
        jobId,
        userId: currentUser?.uid || 'guest',
        postId: newPost.id,
        status: 'pending',
        createdAt: new Date().toISOString(),
        scheduledAt: null,
        mediaUrls: mediaUrls || [],
        caption: content,
      };

      await setDoc(doc(db, 'publishJobs', jobId), jobData);
      await setDoc(doc(db, 'publish_jobs', jobId), jobData).catch(() => {});

      setContent('');
      setMediaUrls([]);
      setDraftStatus('idle');
      setDraftSavedAt(null);
      await deleteDoc(doc(db, 'drafts', draftDocId)).catch(() => {});

      publishPostNow(newPost).catch((err) => {
        console.error("Backend publish execution error:", err);
      });

      addNotification('success', 'Post Published', 'Your content has been published successfully.');
      setActiveView('activity');
    } catch (err: any) {
      console.error("Publishing error:", err);
      addNotification('error', 'Publishing Failed', err.message || 'Failed to dispatch publish job.');
    } finally {
      setIsPublishing(false);
      setPendingPublishData(null);
    }
  };

  // Drag and Drop files over page/dropzone
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files).filter(
        (f: File) => f.type.startsWith('image/') || f.type.startsWith('video/')
      ) as File[];
      if (files.length > 0) {
        handleProcessUpload(files);
      }
    }
  };

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDropFiles}
      className="max-w-3xl mx-auto space-y-8 pb-12 relative"
    >
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={fileInputRef}
        multiple
        accept="image/*,video/*"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        type="file"
        ref={replaceFileInputRef}
        accept="image/*,video/*"
        onChange={handleReplaceFileInputChange}
        className="hidden"
      />

      {/* Drag & Drop Overlay */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center border-4 border-dashed border-indigo-500 text-white p-6 animate-in fade-in duration-150">
          <Upload className="w-16 h-16 text-indigo-400 animate-bounce mb-4" />
          <h2 className="text-2xl font-black tracking-tight">Drop files to attach</h2>
          <p className="text-sm text-slate-300 mt-1">Supports images and videos</p>
        </div>
      )}

      {/* TEMPLATES POPUP MODAL */}
      {showTemplatesModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-[#161b26] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-5 text-slate-200 font-sans">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white tracking-tight">Post Templates</h2>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-400 font-semibold">
                      {templates.length}/10
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">Reusable captions and hashtag presets</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {templateMode === 'list' && (
                  <button
                    type="button"
                    onClick={openCreateTemplateModal}
                    disabled={templates.length >= 10}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowTemplatesModal(false)}
                  className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {templateMode === 'list' && (
              <div className="space-y-4">
                {templates.length === 0 ? (
                  <div className="py-10 text-center space-y-3 bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-6">
                    <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-400 flex items-center justify-center mx-auto border border-white/5">
                      <FileText className="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">No templates yet.</p>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">Create templates for your frequent post formats and hashtag groups.</p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreateTemplateModal}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/20"
                    >
                      <Plus className="w-4 h-4" />
                      Create Template
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {templates.map((tpl) => (
                      <div
                        key={tpl.templateId}
                        className="group bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 rounded-2xl p-4 transition-all space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-xs font-bold text-white tracking-tight line-clamp-1">{tpl.title}</h3>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleUseTemplate(tpl)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-1 shadow-sm"
                            >
                              Use
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateTemplate(tpl)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditTemplateModal(tpl)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTemplate(tpl.templateId, tpl.title)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {tpl.caption && (
                          <p className="text-xs text-slate-300/90 whitespace-pre-line line-clamp-2 leading-relaxed bg-black/20 p-2.5 rounded-xl border border-white/5 font-normal">
                            {tpl.caption}
                          </p>
                        )}

                        {tpl.hashtags && (
                          <div className="flex items-center gap-1 text-[11px] font-mono text-indigo-400/90 truncate">
                            <span className="text-slate-500 font-sans">Tags:</span> {tpl.hashtags}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(templateMode === 'create' || templateMode === 'edit') && (
              <form onSubmit={handleSaveTemplate} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Title *</label>
                  <input
                    type="text"
                    value={templateTitle}
                    onChange={(e) => setTemplateTitle(e.target.value)}
                    placeholder="e.g. Weekly Update, Announcement"
                    required
                    className="w-full text-xs p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Caption</label>
                  </div>
                  <textarea
                    value={templateCaption}
                    onChange={(e) => setTemplateCaption(e.target.value)}
                    placeholder="Write template text..."
                    rows={4}
                    className="w-full text-xs p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-none leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Default Hashtags (Optional)</label>
                  <input
                    type="text"
                    value={templateHashtags}
                    onChange={(e) => setTemplateHashtags(e.target.value)}
                    placeholder="e.g. #media #updates"
                    className="w-full text-xs p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setTemplateMode('list')}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingTemplate}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition-colors shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
                  >
                    {isSavingTemplate && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {templateMode === 'create' ? 'Create Template' : 'Update Template'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Create Post</h1>
          <p className="text-xs text-slate-400 mt-1">Write captions, attach media, and publish your content.</p>
        </div>

        <button
          onClick={() => setShowMobilePreviewModal(true)}
          className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 font-bold text-xs transition-all shadow-sm"
        >
          <Eye className="w-4 h-4 text-indigo-400" />
          <span>Preview Post</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Steps */}
        <div className="lg:col-span-7 space-y-6">

          {/* STEP 1: CAPTION */}
          <div className="bg-[#121218] rounded-3xl p-6 border border-white/10 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">1</span>
                Write Caption
              </label>
              <div className="flex items-center gap-3">
                {draftStatus === 'saving' && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/20 animate-pulse">
                    <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
                    Saving...
                  </span>
                )}
                {draftStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400 bg-emerald-400/10 px-2.5 py-1 rounded-full border border-emerald-400/20">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Saved{draftSavedAt ? ` ${draftSavedAt}` : ''}
                  </span>
                )}

                {(content.trim().length > 0 || mediaUrls.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setShowDiscardModal(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-xs font-semibold text-rose-300 hover:text-rose-200 transition-colors shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    Discard Draft
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowVersionHistoryModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors shadow-sm"
                >
                  <History className="w-3.5 h-3.5 text-indigo-400" />
                  Version History
                </button>

                <button
                  type="button"
                  onClick={() => setShowHashtagModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-xs font-semibold text-indigo-300 hover:text-indigo-200 transition-colors shadow-sm"
                >
                  <Hash className="w-3.5 h-3.5 text-indigo-400" />
                  Hashtags
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTemplateMode('list');
                    setShowTemplatesModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-xs font-semibold text-indigo-300 hover:text-indigo-200 transition-colors shadow-sm"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  Templates
                  {templates.length > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 text-[10px] bg-indigo-500/20 text-indigo-300 rounded-full font-mono font-bold">
                      {templates.length}
                    </span>
                  )}
                </button>
                <span className="text-xs font-mono text-slate-400">
                  {content.length} characters
                </span>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What would you like to share? Paste text or start typing..."
              className="w-full text-sm sm:text-base p-4 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none leading-relaxed min-h-[140px]"
            />
          </div>

          {/* STEP 2: MEDIA */}
          <div className="bg-[#121218] rounded-3xl p-6 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">2</span>
                Upload Images or Videos
              </label>
              <span className="text-[11px] text-slate-400">
                Drag & drop or Ctrl+V anywhere
              </span>
            </div>

            {isUploading && (
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs flex items-center gap-2.5 animate-pulse">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                <span className="font-semibold">{uploadProgressMsg || 'Uploading media...'}</span>
              </div>
            )}

            {mediaUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {mediaUrls.map((url, idx) => {
                  const isVideo = url.match(/\.(mp4|webm|mov|mkv)$/i) || url.includes('/video/upload/');
                  return (
                    <div
                      key={idx}
                      draggable
                      onDragStart={() => setDraggedMediaIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedMediaIndex !== null && draggedMediaIndex !== idx) {
                          handleMoveMedia(draggedMediaIndex, idx);
                        }
                        setDraggedMediaIndex(null);
                      }}
                      className="relative group rounded-2xl overflow-hidden aspect-video border border-white/10 bg-slate-900 shadow-md"
                    >
                      {isVideo ? (
                        <video src={url} className="w-full h-full object-cover" />
                      ) : (
                        <img src={url} alt="Attached media" className="w-full h-full object-cover" />
                      )}

                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-bold text-white flex items-center gap-1">
                        {isVideo ? <VideoIcon className="w-3 h-3 text-indigo-400" /> : <ImageIcon className="w-3 h-3 text-emerald-400" />}
                        <span>{isVideo ? 'Video' : 'Image'}</span>
                      </div>

                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                        {idx > 0 && (
                          <button
                            onClick={() => handleMoveMedia(idx, idx - 1)}
                            className="p-1.5 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setEditingMediaIndex(idx)}
                          className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-500 transition-colors flex items-center gap-1 shadow-sm"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>

                        <button
                          onClick={() => handleReplaceClick(idx)}
                          className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-500 transition-colors"
                        >
                          Replace
                        </button>

                        {idx < mediaUrls.length - 1 && (
                          <button
                            onClick={() => handleMoveMedia(idx, idx + 1)}
                            className="p-1.5 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          onClick={() => handleRemoveMedia(idx)}
                          className="p-1.5 rounded-full bg-rose-600 text-white hover:bg-rose-500 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/10 rounded-2xl p-6 text-center cursor-pointer hover:bg-white/5 hover:border-indigo-500/50 transition-all group"
            >
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-2 text-slate-400 group-hover:text-indigo-400 group-hover:scale-105 transition-all">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-white">Click to upload images or videos</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Or drag and drop files / paste from clipboard</p>
            </div>
          </div>

          {/* PUBLISH BUTTON */}
          <div className="pt-2">
            <button
              onClick={handlePublish}
              disabled={isPublishing || isUploading || undoCountdown !== null}
              className="w-full py-4 rounded-2xl font-black text-sm tracking-wide text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : undoCountdown !== null ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Publishing in {undoCountdown}s...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>Publish Post</span>
                </>
              )}
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: PREVIEW PANEL */}
        <div className="hidden lg:block lg:col-span-5 sticky top-6">
          <PostPreviewPanel
            content={content}
            mediaUrls={mediaUrls}
          />
        </div>
      </div>

      {/* MEDIA EDITOR MODAL */}
      {editingMediaIndex !== null && mediaUrls[editingMediaIndex] && (
        <MediaEditorModal
          isOpen={editingMediaIndex !== null}
          onClose={() => setEditingMediaIndex(null)}
          mediaUrl={mediaUrls[editingMediaIndex]}
          onSave={handleSaveEditedMedia}
        />
      )}

      {/* MOBILE PREVIEW MODAL */}
      {showMobilePreviewModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#121218] border border-white/10 rounded-3xl p-5 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="font-bold text-white text-sm">Post Preview</span>
              <button
                type="button"
                onClick={() => setShowMobilePreviewModal(false)}
                className="p-1.5 rounded-xl bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <PostPreviewPanel
              content={content}
              mediaUrls={mediaUrls}
            />
          </div>
        </div>
      )}

      {/* 5-SECOND COUNTDOWN & UNDO OVERLAY */}
      {undoCountdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#121218] border border-indigo-500/30 rounded-3xl p-8 max-w-md w-full shadow-2xl text-center space-y-6 relative overflow-hidden">
            <div className="absolute -top-12 -left-12 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />

            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  className="stroke-white/10"
                  strokeWidth="6"
                  fill="transparent"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  className="stroke-indigo-500 transition-all duration-1000 ease-linear"
                  strokeWidth="6"
                  fill="transparent"
                  strokeDasharray={251.2}
                  strokeDashoffset={251.2 * (1 - undoCountdown / 5)}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-4xl font-black text-white font-mono tracking-tight">
                {undoCountdown}
              </span>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-white tracking-tight">Publishing in {undoCountdown}...</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Click <span className="text-white font-bold">Undo</span> to cancel and keep as draft.
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={handleUndoPublish}
                className="w-full py-3.5 px-6 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white font-bold text-sm shadow-lg shadow-rose-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Undo Publish</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={showDiscardModal}
        onClose={() => setShowDiscardModal(false)}
        onConfirm={handleConfirmDiscardDraft}
        title="Discard Draft?"
        description="Are you sure you want to discard this draft? Your caption and attached media will be permanently cleared."
        confirmText="Discard Draft"
        cancelText="Keep Editing"
        variant="danger"
        isLoading={isDiscarding}
      />

      <VersionHistoryModal
        isOpen={showVersionHistoryModal}
        onClose={() => setShowVersionHistoryModal(false)}
        postId={draftDocId}
        onRestore={handleRestoreVersion}
      />

      <HashtagCollectionsModal
        isOpen={showHashtagModal}
        onClose={() => setShowHashtagModal(false)}
        onInsertTags={handleInsertHashtags}
      />
    </div>
  );
};
