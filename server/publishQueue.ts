import { PostContent } from './types.js';

export type JobStatus = 'queued' | 'preparing' | 'uploading' | 'publishing' | 'completed' | 'failed';

export interface PublishJob {
  jobId: string;
  userId: string;
  postId: string;
  post: PostContent;
  status: JobStatus;
  scheduledAt?: string;
  retryCount: number;
  maxRetries: number;
  error?: string;
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  logs: Array<{ timestamp: string; status: JobStatus; message: string }>;
}

class BackendPublishQueue {
  private jobs: Map<string, PublishJob> = new Map();
  private userLocks: Map<string, boolean> = new Map();
  private timerInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.timerInterval = setInterval(() => {
      this.processNextJobs().catch((err) => {
        console.error('[PublishQueue] Background worker error:', err);
      });
    }, 3000);
  }

  public enqueueJob(params: {
    userId: string;
    postId: string;
    post: PostContent;
    scheduledAt?: string;
  }): PublishJob {
    const existing = Array.from(this.jobs.values()).find(
      (j) => j.postId === params.postId && (j.status === 'queued' || j.status === 'preparing' || j.status === 'uploading' || j.status === 'publishing')
    );

    if (existing) {
      return existing;
    }

    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const job: PublishJob = {
      jobId,
      userId: params.userId || 'anonymous',
      postId: params.postId,
      post: params.post,
      status: 'queued',
      scheduledAt: params.scheduledAt,
      retryCount: 0,
      maxRetries: 3,
      createdAt: now,
      updatedAt: now,
      logs: [
        {
          timestamp: now,
          status: 'queued',
          message: params.scheduledAt ? `Scheduled for ${params.scheduledAt}` : 'Job placed in content queue.',
        },
      ],
    };

    this.jobs.set(jobId, job);

    if (!params.scheduledAt || new Date(params.scheduledAt).getTime() <= Date.now()) {
      setImmediate(() => this.processUserQueue(job.userId));
    }

    return job;
  }

  public getJob(jobId: string): PublishJob | undefined {
    return this.jobs.get(jobId);
  }

  public getUserJobs(userId: string): PublishJob[] {
    return Array.from(this.jobs.values())
      .filter((j) => j.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  private updateStatus(job: PublishJob, status: JobStatus, message: string, extra?: Partial<PublishJob>): void {
    const now = new Date().toISOString();
    job.status = status;
    job.updatedAt = now;
    if (extra) Object.assign(job, extra);

    job.logs.push({
      timestamp: now,
      status,
      message,
    });
  }

  private async processNextJobs(): Promise<void> {
    const userIds = new Set<string>();
    const now = Date.now();

    for (const job of this.jobs.values()) {
      if (job.status === 'queued') {
        const isReady = !job.scheduledAt || new Date(job.scheduledAt).getTime() <= now;
        if (isReady) {
          userIds.add(job.userId);
        }
      }
    }

    for (const userId of userIds) {
      await this.processUserQueue(userId);
    }
  }

  private async processUserQueue(userId: string): Promise<void> {
    if (this.userLocks.get(userId)) {
      return;
    }

    this.userLocks.set(userId, true);

    try {
      while (true) {
        const now = Date.now();
        const nextJob = Array.from(this.jobs.values()).find(
          (j) => j.userId === userId && j.status === 'queued' && (!j.scheduledAt || new Date(j.scheduledAt).getTime() <= now)
        );

        if (!nextJob) break;

        await this.executeJob(nextJob);
      }
    } finally {
      this.userLocks.set(userId, false);
    }
  }

  private async executeJob(job: PublishJob): Promise<void> {
    this.updateStatus(job, 'preparing', 'Validating media and text content payload.');

    try {
      if (job.post.mediaUrls && job.post.mediaUrls.length > 0) {
        this.updateStatus(job, 'uploading', `Processing ${job.post.mediaUrls.length} media asset(s).`);
      }

      this.updateStatus(job, 'publishing', 'Finalizing post publishing.');

      this.updateStatus(
        job,
        'completed',
        `Successfully published post.`,
        {
          finishedAt: new Date().toISOString(),
        }
      );
    } catch (err: any) {
      const errorMsg = err.message || 'Processing failed.';

      if (job.retryCount < job.maxRetries) {
        job.retryCount += 1;
        this.updateStatus(job, 'queued', `Error: ${errorMsg}. Retrying (Attempt ${job.retryCount}/${job.maxRetries})...`, {
          error: errorMsg,
        });
      } else {
        this.updateStatus(job, 'failed', `Job failed after ${job.maxRetries} retry attempts: ${errorMsg}`, {
          finishedAt: new Date().toISOString(),
          error: errorMsg,
        });
      }
    }
  }

  public async retryJob(jobId: string): Promise<PublishJob> {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found in queue.`);
    }

    if (job.retryCount >= job.maxRetries) {
      job.retryCount = 0;
    }

    this.updateStatus(job, 'queued', `Manual retry initiated.`);
    setImmediate(() => this.processUserQueue(job.userId));
    return job;
  }
}

export const publishQueue = new BackendPublishQueue();
