import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { 
  Post, 
  QueueSlot, 
  NotificationItem, 
  ScheduledPostItem,
  DraftItem,
  MediaAsset,
  AnalyticsRecord,
  UserSubscription,
  PublishJob,
  ActivityLog,
  ActivityItem,
  PostTemplate,
  HashtagCollection,
  PostVersion
} from '../types';
import { useAuth } from './AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc,
  getDocs
} from 'firebase/firestore';

type ViewMode = 'dashboard' | 'composer' | 'calendar' | 'queue' | 'analytics' | 'media' | 'billing' | 'settings' | 'activity';

interface AppContextType {
  activeView: ViewMode;
  setActiveView: (view: ViewMode) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  toggleDarkMode: () => void;
  
  // Posts
  posts: Post[];
  editingPost: Post | null;
  setEditingPost: (post: Post | null) => void;
  createPost: (postData: Partial<Post>) => Promise<Post>;
  updatePost: (id: string, updates: Partial<Post>) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  duplicatePost: (post: Post) => Promise<void>;
  
  // Publish Engine Jobs & Activities
  publishJobs: PublishJob[];
  activityLogs: ActivityLog[];
  activities: ActivityItem[];
  publishPostNow: (post: Post) => Promise<{ success: boolean; jobs: PublishJob[] }>;
  retryPublishJob: (job: PublishJob) => Promise<boolean>;
  cancelPublishJob: (jobId: string) => Promise<void>;
  logActivity: (
    action: ActivityLog['action'], 
    status?: ActivityLog['status'], 
    details?: string, 
    postId?: string
  ) => Promise<void>;

  // Queue slots & scheduled posts
  queueSlots: QueueSlot[];
  scheduledPosts: ScheduledPostItem[];
  addQueueSlot: (dayOfWeek: number, time: string) => Promise<void>;
  toggleQueueSlot: (id: string) => Promise<void>;
  deleteQueueSlot: (id: string) => Promise<void>;
  
  // Drafts & Media
  drafts: DraftItem[];
  mediaAssets: MediaAsset[];
  uploadMediaFiles: (files: File[]) => Promise<MediaAsset[]>;
  deleteMediaAsset: (asset: MediaAsset) => Promise<void>;
  
  // Analytics Records
  analyticsRecords: AnalyticsRecord[];

  // Notifications
  notifications: NotificationItem[];
  addNotification: (type: 'info' | 'success' | 'warning' | 'error', title: string, message: string) => void;
  clearNotifications: () => void;

  // Subscriptions
  subscription: UserSubscription | null;

  // Templates
  templates: PostTemplate[];
  createTemplate: (data: { title: string; caption: string; hashtags?: string }) => Promise<PostTemplate | null>;
  updateTemplate: (templateId: string, updates: Partial<PostTemplate>) => Promise<void>;
  deleteTemplate: (templateId: string) => Promise<void>;
  duplicateTemplate: (template: PostTemplate) => Promise<void>;

  // Hashtag Collections
  hashtagCollections: HashtagCollection[];
  createHashtagCollection: (name: string, tags: string[]) => Promise<HashtagCollection | null>;
  updateHashtagCollection: (id: string, updates: Partial<HashtagCollection>) => Promise<void>;
  deleteHashtagCollection: (id: string) => Promise<void>;
  duplicateHashtagCollection: (collectionItem: HashtagCollection) => Promise<void>;
  markHashtagCollectionUsed: (id: string) => Promise<void>;

  // Post Version History
  savePostVersion: (postId: string, data: { content: string; mediaUrls?: string[] }) => Promise<PostVersion | null>;
  getPostVersions: (postId: string) => Promise<PostVersion[]>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  
  const [activeView, setActiveView] = useState<ViewMode>('composer');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('orvix_theme') === 'dark';
  });

  const [posts, setPosts] = useState<Post[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [publishJobs, setPublishJobs] = useState<PublishJob[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [queueSlots, setQueueSlots] = useState<QueueSlot[]>([]);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPostItem[]>([]);
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [analyticsRecords, setAnalyticsRecords] = useState<AnalyticsRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [templates, setTemplates] = useState<PostTemplate[]>([]);
  const [hashtagCollections, setHashtagCollections] = useState<HashtagCollection[]>([]);

  // Dark mode effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('orvix_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('orvix_theme', 'light');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  // Realtime Firestore Listeners when authenticated
  useEffect(() => {
    if (!currentUser) {
      setPosts([]);
      setScheduledPosts([]);
      setDrafts([]);
      setMediaAssets([]);
      setAnalyticsRecords([]);
      setNotifications([]);
      setSubscription(null);
      setActivities([]);
      return;
    }

    const uid = currentUser.uid;

    // 1. Posts listener
    const postsQuery = query(collection(db, 'posts'), where('userId', '==', uid));
    const unsubPosts = onSnapshot(postsQuery, (snapshot) => {
      const loaded: Post[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as Post);
      });
      setPosts(loaded);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'posts');
    });

    // 2. Scheduled Posts listener
    const schedQuery = query(collection(db, 'scheduled_posts'), where('userId', '==', uid));
    const unsubSched = onSnapshot(schedQuery, (snapshot) => {
      const loaded: ScheduledPostItem[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as ScheduledPostItem);
      });
      setScheduledPosts(loaded);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'scheduled_posts');
    });

    // 3. Drafts listener
    const draftsQuery = query(collection(db, 'drafts'), where('userId', '==', uid));
    const unsubDrafts = onSnapshot(draftsQuery, (snapshot) => {
      const loaded: DraftItem[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as DraftItem);
      });
      setDrafts(loaded);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'drafts');
    });

    // 4. Media listener
    const mediaQuery = query(collection(db, 'media'), where('userId', '==', uid));
    const unsubMedia = onSnapshot(mediaQuery, (snapshot) => {
      const loaded: MediaAsset[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as MediaAsset);
      });
      setMediaAssets(loaded);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'media');
    });

    // 5. Notifications listener
    const notifQuery = query(collection(db, 'notifications'), where('userId', '==', uid));
    const unsubNotifs = onSnapshot(notifQuery, (snapshot) => {
      const loaded: NotificationItem[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as NotificationItem);
      });
      setNotifications(loaded);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'notifications');
    });

    // 6. Subscriptions listener
    const subQuery = query(collection(db, 'subscriptions'), where('userId', '==', uid));
    const unsubSub = onSnapshot(subQuery, (snapshot) => {
      if (!snapshot.empty) {
        const firstDoc = snapshot.docs[0];
        setSubscription({ id: firstDoc.id, ...firstDoc.data() } as UserSubscription);
      } else {
        setSubscription(null);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'subscriptions');
    });

    // 7. Publish Jobs listener
    const jobsQuery = query(collection(db, 'publishJobs'), where('userId', '==', uid));
    const unsubJobs = onSnapshot(jobsQuery, (snapshot) => {
      const loaded: PublishJob[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ jobId: docSnap.id, ...docSnap.data() } as PublishJob);
      });
      setPublishJobs(loaded);
    }, () => {
      const altJobsQuery = query(collection(db, 'publish_jobs'), where('userId', '==', uid));
      onSnapshot(altJobsQuery, (altSnap) => {
        const altLoaded: PublishJob[] = [];
        altSnap.forEach((docSnap) => {
          altLoaded.push({ jobId: docSnap.id, ...docSnap.data() } as PublishJob);
        });
        setPublishJobs(altLoaded);
      });
    });

    // 8. Activity Logs listener
    const activityQuery = query(collection(db, 'activityLogs'), where('userId', '==', uid));
    const unsubActivity = onSnapshot(activityQuery, (snapshot) => {
      const loaded: ActivityLog[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as ActivityLog);
      });
      loaded.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setActivityLogs(loaded);
    }, () => {
      const altActivityQuery = query(collection(db, 'activity_logs'), where('userId', '==', uid));
      onSnapshot(altActivityQuery, (altSnap) => {
        const altLoaded: ActivityLog[] = [];
        altSnap.forEach((docSnap) => {
          altLoaded.push({ id: docSnap.id, ...docSnap.data() } as ActivityLog);
        });
        altLoaded.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setActivityLogs(altLoaded);
      });
    });

    // 9. Activity Collection listener
    const activityCollQuery = query(collection(db, 'activity'), where('userId', '==', uid));
    const unsubActivityColl = onSnapshot(activityCollQuery, (snapshot) => {
      const loaded: ActivityItem[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ activityId: docSnap.id, ...docSnap.data() } as ActivityItem);
      });
      loaded.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setActivities(loaded);
    }, (err) => {
      console.warn("Activity listener notice:", err);
    });

    // 10. Templates listener
    const templatesQuery = query(collection(db, 'templates'), where('userId', '==', uid));
    const unsubTemplates = onSnapshot(templatesQuery, (snapshot) => {
      const loaded: PostTemplate[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loaded.push({ templateId: docSnap.id, ...data } as PostTemplate);
      });
      loaded.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setTemplates(loaded);
    }, (err) => {
      console.warn("Templates listener notice:", err);
    });

    // 11. Hashtag Collections listener
    const hashtagsQuery = query(collection(db, 'hashtag_collections'), where('userId', '==', uid));
    const unsubHashtags = onSnapshot(hashtagsQuery, async (snapshot) => {
      if (snapshot.empty) {
        const defaults = [
          { name: 'Tech', tags: ['#Tech', '#Innovation', '#Software', '#AI', '#Coding', '#TechNews'] },
          { name: 'Travel', tags: ['#Travel', '#Wanderlust', '#Adventure', '#Explore', '#TravelGram', '#Vacation'] },
          { name: 'Fitness', tags: ['#Fitness', '#Workout', '#Health', '#Gym', '#FitLife', '#Motivation'] },
          { name: 'Business', tags: ['#Business', '#Entrepreneurship', '#Leadership', '#Marketing', '#Success', '#Growth'] },
        ];
        for (const def of defaults) {
          const newId = `ht_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          await setDoc(doc(db, 'hashtag_collections', newId), {
            id: newId,
            userId: uid,
            name: def.name,
            tags: def.tags,
            createdAt: new Date().toISOString(),
          }).catch(() => {});
        }
      } else {
        const loaded: HashtagCollection[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          loaded.push({ id: docSnap.id, ...data } as HashtagCollection);
        });
        loaded.sort((a, b) => {
          const timeA = a.lastUsedAt ? new Date(a.lastUsedAt).getTime() : new Date(a.createdAt).getTime();
          const timeB = b.lastUsedAt ? new Date(b.lastUsedAt).getTime() : new Date(b.createdAt).getTime();
          return timeB - timeA;
        });
        setHashtagCollections(loaded);
      }
    }, (err) => {
      console.warn("Hashtag collections listener notice:", err);
    });

    return () => {
      unsubPosts();
      unsubSched();
      unsubDrafts();
      unsubMedia();
      unsubNotifs();
      unsubSub();
      unsubJobs();
      unsubActivity();
      unsubActivityColl();
      unsubTemplates();
      unsubHashtags();
    };
  }, [currentUser]);

  // Notifications helper
  const addNotification = async (type: 'info' | 'success' | 'warning' | 'error', title: string, message: string) => {
    const id = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newNotif: NotificationItem = {
      id,
      userId: currentUser?.uid,
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [newNotif, ...prev]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'notifications', id), newNotif);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `notifications/${id}`);
      }
    }
  };

  const clearNotifications = () => setNotifications([]);

  // Post Actions
  const createPost = async (postData: Partial<Post>): Promise<Post> => {
    if (!currentUser) throw new Error('User must be logged in to create posts.');

    const newPost: Post = {
      id: `post_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: currentUser.uid,
      content: postData.content || '',
      mediaUrls: postData.mediaUrls || [],
      status: postData.status || 'draft',
      scheduledAt: postData.scheduledAt,
      publishedAt: postData.status === 'published' ? new Date().toISOString() : undefined,
      aiGenerated: postData.aiGenerated || false,
      hashtags: postData.hashtags || [],
      firstComment: postData.firstComment || '',
      analytics: { impressions: 0, likes: 0, shares: 0, clicks: 0 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'posts', newPost.id), newPost);

      if (newPost.status === 'scheduled' && newPost.scheduledAt) {
        const schedItem: ScheduledPostItem = {
          id: `sched_${newPost.id}`,
          userId: currentUser.uid,
          postId: newPost.id,
          scheduledAt: newPost.scheduledAt,
          status: 'queued',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'scheduled_posts', schedItem.id), schedItem);
      }

      if (newPost.status === 'draft') {
        const draftItem: DraftItem = {
          id: `draft_${newPost.id}`,
          userId: currentUser.uid,
          content: newPost.content,
          mediaUrls: newPost.mediaUrls,
          updatedAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'drafts', draftItem.id), draftItem);
      }

      const actId = `act_${newPost.id}`;
      await setDoc(doc(db, 'activity', actId), {
        activityId: actId,
        userId: currentUser.uid,
        postId: newPost.id,
        status: newPost.status,
        error: '',
        createdAt: newPost.createdAt,
        publishedUrl: '',
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `posts/${newPost.id}`);
    }

    const statusMsg = 
      newPost.status === 'scheduled' 
        ? `Scheduled for ${new Date(newPost.scheduledAt || '').toLocaleString()}`
        : newPost.status === 'published' 
        ? 'Published immediately!'
        : 'Saved as draft.';

    addNotification('success', 'Post Created', statusMsg);
    return newPost;
  };

  const updatePost = async (id: string, updates: Partial<Post>) => {
    if (!currentUser) return;
    const updatedAt = new Date().toISOString();

    try {
      await updateDoc(doc(db, 'posts', id), { ...updates, updatedAt });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `posts/${id}`);
    }

    addNotification('info', 'Post Updated', 'Changes were saved successfully.');
  };

  const deletePost = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'posts', id));
      deleteDoc(doc(db, 'scheduled_posts', `sched_${id}`)).catch(() => {});
      deleteDoc(doc(db, 'drafts', `draft_${id}`)).catch(() => {});
      deleteDoc(doc(db, 'activity', `act_${id}`)).catch(() => {});
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `posts/${id}`);
    }

    addNotification('info', 'Post Deleted', 'The post was removed.');
  };

  const duplicatePost = async (post: Post) => {
    const duplicatedData: Partial<Post> = {
      content: post.content || '',
      mediaUrls: post.mediaUrls ? [...post.mediaUrls] : [],
      status: 'draft',
      scheduledAt: post.scheduledAt || undefined,
      hashtags: post.hashtags ? [...post.hashtags] : [],
      firstComment: post.firstComment || '',
    };
    const newPost = await createPost(duplicatedData);
    setEditingPost(newPost);
    setActiveView('composer');
    addNotification('success', 'Post Duplicated', 'Post duplicated successfully.');
  };

  // Activity Logger
  const logActivity = async (
    action: ActivityLog['action'],
    status: ActivityLog['status'] = 'info',
    details: string = '',
    postId?: string
  ) => {
    if (!currentUser) return;
    const logId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const logEntry: ActivityLog = {
      id: logId,
      userId: currentUser.uid,
      action,
      status,
      timestamp: new Date().toISOString(),
      details,
      postId,
    };
    try {
      await setDoc(doc(db, 'activityLogs', logId), logEntry);
      await setDoc(doc(db, 'activity_logs', logId), logEntry);
    } catch (e) {
      console.warn("Activity log error:", e);
    }
  };

  // Publish Engine Execution Functions
  const publishPostNow = async (post: Post): Promise<{ success: boolean; jobs: PublishJob[] }> => {
    if (!currentUser) {
      addNotification('warning', 'Auth Required', 'Please sign in to publish posts.');
      return { success: false, jobs: [] };
    }

    if ((!post.content || post.content.trim().length === 0) && (!post.mediaUrls || post.mediaUrls.length === 0)) {
      addNotification('warning', 'Invalid Content', 'Please enter content or attach media.');
      return { success: false, jobs: [] };
    }

    addNotification('info', 'Publishing...', 'Processing post publish request...');
    
    await updateDoc(doc(db, 'posts', post.id), {
      status: 'publishing',
      updatedAt: new Date().toISOString(),
    }).catch(() => {});

    const actId = `act_${post.id}`;
    await setDoc(doc(db, 'activity', actId), {
      activityId: actId,
      userId: currentUser.uid,
      postId: post.id,
      status: 'publishing',
      error: '',
      createdAt: new Date().toISOString(),
    }, { merge: true }).catch(() => {});

    await logActivity('publish_started', 'info', `Initiated publication for post: "${post.content.substring(0, 30)}..."`, post.id);

    try {
      const response = await apiFetch('/api/publish/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          userId: currentUser.uid,
          content: post.content,
          mediaUrls: post.mediaUrls,
        }),
      });

      const data = await response.json();

      const jobs = (data.jobs || []) as PublishJob[];

      if (jobs.length > 0) {
        for (const job of jobs) {
          await setDoc(doc(db, 'publishJobs', job.jobId), job).catch(() => {});
          await setDoc(doc(db, 'publish_jobs', job.jobId), job).catch(() => {});
        }
      }

      await updateDoc(doc(db, 'posts', post.id), {
        status: 'published',
        publishedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).catch(() => {});

      addNotification('success', 'Published Successfully', 'Post published successfully.');
      return { success: true, jobs };
    } catch (err: any) {
      console.error("publishPostNow error:", err);
      await updateDoc(doc(db, 'posts', post.id), {
        status: 'failed',
        updatedAt: new Date().toISOString(),
      }).catch(() => {});

      await logActivity('publish_failed', 'error', `Publishing error: ${err.message}`, post.id);
      addNotification('error', 'Publishing Failed', err.message || 'Error while attempting to publish.');
      return { success: false, jobs: [] };
    }
  };

  const retryPublishJob = async (job: PublishJob): Promise<boolean> => {
    if (!currentUser) return false;

    if (job.retryCount >= 3) {
      addNotification('warning', 'Retry Limit Reached', 'Maximum 3 automatic retries allowed for this job.');
      return false;
    }

    addNotification('info', 'Retry Started', `Retrying job (Attempt ${job.retryCount + 1}/3)...`);

    const linkedPost = posts.find((p) => p.id === job.postId);

    await logActivity('publish_retry', 'warning', `Retry attempt ${job.retryCount + 1} started for job ${job.jobId}`, job.postId);

    try {
      const res = await apiFetch('/api/publish/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job.jobId,
          postId: job.postId,
          content: linkedPost?.content || 'Post content',
          mediaUrls: linkedPost?.mediaUrls || [],
        }),
      });

      const data = await res.json();

      const updatedJob: PublishJob = {
        ...job,
        status: data.status || (data.success ? 'published' : 'failed'),
        retryCount: job.retryCount + 1,
        finishedAt: new Date().toISOString(),
        error: data.error,
      };

      await setDoc(doc(db, 'publishJobs', job.jobId), updatedJob, { merge: true }).catch(() => {});

      if (data.success) {
        await logActivity('publish_success', 'success', `Retry attempt #${updatedJob.retryCount} succeeded`, job.postId);
        addNotification('success', 'Published Successfully', `Retry succeeded!`);

        if (linkedPost) {
          await updateDoc(doc(db, 'posts', linkedPost.id), {
            status: 'published',
            publishedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        }
        return true;
      } else {
        await logActivity('publish_failed', 'error', `Retry attempt #${updatedJob.retryCount} failed: ${data.error}`, job.postId);
        addNotification('error', 'Publishing Failed', data.error || 'Retry attempt failed.');
        return false;
      }
    } catch (err: any) {
      addNotification('error', 'Publishing Failed', err.message || 'Retry request error.');
      return false;
    }
  };

  const cancelPublishJob = async (jobId: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'publishJobs', jobId), { status: 'cancelled', finishedAt: new Date().toISOString() }).catch(() => {});
      await updateDoc(doc(db, 'publish_jobs', jobId), { status: 'cancelled', finishedAt: new Date().toISOString() }).catch(() => {});
      addNotification('info', 'Job Cancelled', `Publishing job ${jobId} was cancelled.`);
    } catch (e) {
      console.warn("Cancel job error:", e);
    }
  };

  // Queue Slot Actions
  const addQueueSlot = async (dayOfWeek: number, time: string) => {
    if (!currentUser) return;
    const newSlot: QueueSlot = {
      id: `qs_${Date.now()}`,
      userId: currentUser.uid,
      dayOfWeek,
      time,
      isEnabled: true,
    };
    try {
      await setDoc(doc(db, 'settings', `queue_${newSlot.id}`), {
        userId: currentUser.uid,
        slot: newSlot,
      });
      addNotification('success', 'Queue Slot Added', `Added slot for ${time}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `settings/queue_${newSlot.id}`);
    }
  };

  const toggleQueueSlot = async (id: string) => {
    setQueueSlots((prev) =>
      prev.map((qs) => (qs.id === id ? { ...qs, isEnabled: !qs.isEnabled } : qs))
    );
  };

  const deleteQueueSlot = async (id: string) => {
    setQueueSlots((prev) => prev.filter((qs) => qs.id !== id));
  };

  // Cloudinary Media Actions
  const uploadMediaFiles = async (files: File[]): Promise<MediaAsset[]> => {
    const uid = currentUser?.uid || 'guest_user';
    if (!files || files.length === 0) return [];

    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));

    const response = await apiFetch('/api/media/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Cloudinary upload failed.');
    }

    const uploadedAssets: MediaAsset[] = [];

    for (const item of data.media) {
      const assetDoc: MediaAsset = {
        id: item.mediaId,
        mediaId: item.mediaId,
        userId: uid,
        cloudinaryPublicId: item.cloudinaryPublicId,
        secureUrl: item.secureUrl,
        thumbnailUrl: item.thumbnailUrl,
        resourceType: item.resourceType,
        format: item.format,
        width: item.width,
        height: item.height,
        size: item.size,
        duration: item.duration,
        folder: item.folder,
        uploadedAt: item.uploadedAt,
        usedInPosts: 0,
        originalName: item.originalName,
        fileName: item.originalName,
        fileUrl: item.secureUrl,
        fileType: item.format,
        fileSize: item.size,
      };

      try {
        await setDoc(doc(db, 'media', assetDoc.id), assetDoc);
        uploadedAssets.push(assetDoc);
      } catch (e) {
        uploadedAssets.push(assetDoc);
      }
    }

    setMediaAssets((prev) => {
      const combined = [...uploadedAssets, ...prev];
      const uniqueMap = new Map();
      combined.forEach((a) => uniqueMap.set(a.id, a));
      return Array.from(uniqueMap.values());
    });

    addNotification('success', 'Upload Complete', `Uploaded ${uploadedAssets.length} asset(s) to Cloudinary.`);
    return uploadedAssets;
  };

  const deleteMediaAsset = async (asset: MediaAsset) => {
    try {
      if (asset.cloudinaryPublicId) {
        await apiFetch('/api/media/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            publicId: asset.cloudinaryPublicId,
            resourceType: asset.resourceType || 'image',
          }),
        });
      }

      await deleteDoc(doc(db, 'media', asset.id));
      setMediaAssets((prev) => prev.filter((m) => m.id !== asset.id));
      addNotification('info', 'Media Deleted', 'Asset removed from Cloudinary and media library.');
    } catch (e) {
      console.warn('Delete media asset error:', e);
      setMediaAssets((prev) => prev.filter((m) => m.id !== asset.id));
    }
  };

  // Template CRUD Handlers
  const createTemplate = async (data: { title: string; caption: string; hashtags?: string }): Promise<PostTemplate | null> => {
    if (!currentUser) return null;

    const templateId = `tpl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const newTemplate: PostTemplate = {
      templateId,
      userId: currentUser.uid,
      title: data.title?.trim() || 'Untitled Template',
      caption: data.caption || '',
      hashtags: data.hashtags || '',
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'templates', templateId), newTemplate);
      addNotification('success', 'Template Saved', `Saved template "${newTemplate.title}".`);
      return newTemplate;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `templates/${templateId}`);
      return null;
    }
  };

  const updateTemplate = async (templateId: string, updates: Partial<PostTemplate>) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'templates', templateId), {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      addNotification('success', 'Template Updated', 'Template updated successfully.');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `templates/${templateId}`);
    }
  };

  const deleteTemplate = async (templateId: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'templates', templateId));
      addNotification('info', 'Template Deleted', 'Template removed.');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `templates/${templateId}`);
    }
  };

  const duplicateTemplate = async (template: PostTemplate) => {
    if (!currentUser) return;
    await createTemplate({
      title: `${template.title} (Copy)`,
      caption: template.caption,
      hashtags: template.hashtags,
    });
  };

  // Hashtag Collections Handlers
  const createHashtagCollection = async (name: string, tags: string[]): Promise<HashtagCollection | null> => {
    if (!currentUser) return null;
    const newId = `ht_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newItem: HashtagCollection = {
      id: newId,
      userId: currentUser.uid,
      name: name.trim(),
      tags: tags.map(t => t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'hashtag_collections', newId), newItem);
      addNotification('success', 'Hashtag Group Created', `Saved group "${newItem.name}".`);
      return newItem;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `hashtag_collections/${newId}`);
      return null;
    }
  };

  const updateHashtagCollection = async (id: string, updates: Partial<HashtagCollection>) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'hashtag_collections', id), updates);
      addNotification('success', 'Hashtag Group Updated', 'Changes saved.');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `hashtag_collections/${id}`);
    }
  };

  const deleteHashtagCollection = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'hashtag_collections', id));
      addNotification('info', 'Hashtag Group Deleted', 'Hashtag group removed.');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `hashtag_collections/${id}`);
    }
  };

  const duplicateHashtagCollection = async (collectionItem: HashtagCollection) => {
    if (!currentUser) return;
    await createHashtagCollection(`${collectionItem.name} (Copy)`, collectionItem.tags);
  };

  const markHashtagCollectionUsed = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'hashtag_collections', id), {
        lastUsedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn("markHashtagCollectionUsed note:", e);
    }
  };

  // Post Version History Handlers
  const savePostVersion = async (postId: string, data: { content: string; mediaUrls?: string[] }) => {
    if (!currentUser || !postId) return null;
    const nowIso = new Date().toISOString();
    const versionId = `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    
    const parentCollection = postId.startsWith('autodraft') || postId.startsWith('draft_') ? 'drafts' : 'posts';
    const versionDocRef = doc(db, parentCollection, postId, 'versions', versionId);
    
    const versionRecord: PostVersion = {
      id: versionId,
      postId,
      userId: currentUser.uid,
      content: data.content,
      mediaUrls: data.mediaUrls || [],
      createdAt: nowIso,
    };

    try {
      await setDoc(versionDocRef, versionRecord);

      const versionsRef = collection(db, parentCollection, postId, 'versions');
      const snap = await getDocs(versionsRef);
      if (snap.docs.length > 10) {
        const sorted = snap.docs.map(d => ({ docId: d.id, ...d.data() } as PostVersion & { docId: string }))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        
        const toDelete = sorted.slice(0, sorted.length - 10);
        for (const item of toDelete) {
          await deleteDoc(doc(db, parentCollection, postId, 'versions', item.docId)).catch(() => {});
        }
      }
      return versionRecord;
    } catch (e) {
      console.warn("savePostVersion error:", e);
      return null;
    }
  };

  const getPostVersions = async (postId: string): Promise<PostVersion[]> => {
    if (!currentUser || !postId) return [];
    const parentCollection = postId.startsWith('autodraft') || postId.startsWith('draft_') ? 'drafts' : 'posts';
    try {
      const snap = await getDocs(collection(db, parentCollection, postId, 'versions'));
      const list: PostVersion[] = [];
      snap.forEach(d => {
        list.push({ id: d.id, ...d.data() } as PostVersion);
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return list.slice(0, 10);
    } catch (e) {
      console.warn("getPostVersions error:", e);
      return [];
    }
  };

  return (
    <AppContext.Provider
      value={{
        activeView,
        setActiveView,
        darkMode,
        setDarkMode,
        toggleDarkMode,
        posts,
        editingPost,
        setEditingPost,
        createPost,
        updatePost,
        deletePost,
        duplicatePost,
        publishJobs,
        activityLogs,
        activities,
        publishPostNow,
        retryPublishJob,
        cancelPublishJob,
        logActivity,
        queueSlots,
        scheduledPosts,
        addQueueSlot,
        toggleQueueSlot,
        deleteQueueSlot,
        drafts,
        mediaAssets,
        uploadMediaFiles,
        deleteMediaAsset,
        analyticsRecords,
        notifications,
        addNotification,
        clearNotifications,
        subscription,
        templates,
        createTemplate,
        updateTemplate,
        deleteTemplate,
        duplicateTemplate,
        hashtagCollections,
        createHashtagCollection,
        updateHashtagCollection,
        deleteHashtagCollection,
        duplicateHashtagCollection,
        markHashtagCollectionUsed,
        savePostVersion,
        getPostVersions,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
