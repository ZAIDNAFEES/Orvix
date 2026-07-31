export interface CommonResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  rateLimited?: boolean;
  retryAfterSeconds?: number;
}

export interface PostContent {
  content: string;
  mediaUrls?: string[];
  firstComment?: string;
  hashtags?: string[];
  boardId?: string;
}
