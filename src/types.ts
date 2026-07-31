import { ClientMetadata } from './lib/clientMetadata';

export type PostStatus = 'draft' | 'scheduled' | 'queued' | 'publishing' | 'published' | 'failed' | 'retrying' | 'cancelled';

export interface PostTemplate {
  templateId: string;
  userId: string;
  title: string;
  caption: string;
  hashtags?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublishJob {
  jobId: string;
  userId: string;
  postId: string;
  status: PostStatus;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  publishedUrl?: string;
  error?: string;
  retryCount: number;
  platformResponse?: any;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: 'publish_started' | 'publish_success' | 'publish_failed' | 'publish_retry' | 'post_deleted';
  status: 'info' | 'success' | 'error' | 'warning';
  timestamp: string;
  details: string;
  postId?: string;
}

export type ActivityStatus = 'publishing' | 'published' | 'scheduled' | 'failed' | 'draft';

export interface ActivityItem {
  activityId: string;
  userId: string;
  postId: string;
  status: ActivityStatus;
  error?: string;
  createdAt: string;
  publishedUrl?: string;
  content?: string;
  mediaUrls?: string[];
}

export interface PostAnalytics {
  impressions: number;
  likes: number;
  shares: number;
  clicks: number;
}

export interface Post {
  id: string;
  userId: string;
  content: string;
  mediaUrls: string[];
  status: PostStatus;
  scheduledAt?: string;
  publishedAt?: string;
  aiGenerated?: boolean;
  hashtags?: string[];
  firstComment?: string;
  analytics?: PostAnalytics;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledPostItem {
  id: string;
  userId: string;
  postId: string;
  scheduledAt: string;
  status: 'queued' | 'publishing' | 'published' | 'failed';
  createdAt: string;
}

export interface DraftItem {
  id: string;
  userId: string;
  title?: string;
  content: string;
  mediaUrls?: string[];
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  mediaId: string;
  userId: string;
  cloudinaryPublicId: string;
  secureUrl: string;
  thumbnailUrl: string;
  resourceType: 'image' | 'video' | 'raw';
  format: string;
  width: number;
  height: number;
  size: number;
  duration?: number;
  folder?: string;
  uploadedAt: string;
  usedInPosts?: number;
  originalName?: string;
  fileName?: string;
  fileUrl?: string;
  fileType?: string;
  fileSize?: number;
}

export interface AnalyticsRecord {
  id: string;
  userId: string;
  postId?: string;
  impressions: number;
  likes: number;
  shares: number;
  clicks: number;
  recordedAt: string;
}

export interface QueueSlot {
  id: string;
  userId: string;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday ... 6 = Saturday
  time: string; // "09:00"
  isEnabled: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  photoURL: string;
  provider: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLogin: string;
  lastActive: string;
  loginCount: number;
  lastLoginProvider: string;
  role: 'user' | 'admin';
  plan: 'free' | 'pro' | 'agency';
  status: 'active' | 'suspended' | 'pending';
  clientMetadata?: ClientMetadata;
  subscriptionPlan?: 'free' | 'pro' | 'agency';
  onboardingCompleted?: boolean;
  timezone?: string;
  theme?: 'light' | 'dark' | 'system';
  notifications?: {
    emailAlerts: boolean;
    postPublished: boolean;
    queueEmpty: boolean;
    weeklyDigest: boolean;
  };
  settings?: Record<string, any>;
}

export interface UserSubscription {
  id: string;
  userId: string;
  plan: 'free' | 'pro' | 'agency';
  status: 'active' | 'canceled' | 'past_due';
  currentPeriodEnd: string;
  createdAt: string;
}

export interface AIGenerateRequest {
  topic: string;
  tone?: string;
  goal?: string;
  includeHashtags?: boolean;
  includeCallToAction?: boolean;
}

export interface AIGenerateResponse {
  caption: string;
  hashtags: string[];
  firstComment?: string;
  suggestedBestTime?: string;
  altText?: string;
}

export interface AIRewriteRequest {
  text: string;
  mode: 'shorter' | 'professional' | 'viral' | 'hashtags';
}

export interface AIRewriteResponse {
  rewrittenText: string;
  improvementSummary: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface PostVersion {
  id: string;
  postId: string;
  userId: string;
  content: string;
  mediaUrls?: string[];
  hashtags?: string[];
  firstComment?: string;
  createdAt: string;
}

export interface HashtagCollection {
  id: string;
  userId: string;
  name: string;
  tags: string[];
  createdAt: string;
  lastUsedAt?: string;
}
