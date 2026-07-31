import { google, youtube_v3 } from "googleapis";
import crypto from "crypto";
import { Readable } from "stream";
import path from "path";
import dotenv from "dotenv";
import type express from "express";

dotenv.config({ path: [path.resolve(process.cwd(), ".env"), path.resolve(process.cwd(), ".env.example")] });

export type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;

// Constants for OAuth scopes
export const YOUTUBE_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
];

export interface YouTubeChannel {
  id: string;
  title: string;
  thumbnail: string;
  subscriberCount: string;
}

export interface StoredSession {
  access_token: string;
  refresh_token?: string;
  expiry_date?: number;
  id_token?: string;
  scope?: string;
  token_type?: string;
  channel?: YouTubeChannel;
  connectedAt: string;
}

// Global in-memory token cache (persists during process lifetime)
let memoryStore: StoredSession | null = null;

/**
 * Gets configured OAuth2Client.
 * Generates redirectUri dynamically: ${APP_URL}/auth/youtube/callback
 */
export function getOAuth2Client(req?: express.Request): OAuth2Client {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  let rawAppUrl = "";

  // 1. Try process.env.BACKEND_URL or process.env.APP_URL first if configured and valid
  const envAppUrl = (process.env.BACKEND_URL || process.env.APP_URL)?.trim();
  if (envAppUrl && !envAppUrl.includes("aistudio.google.com")) {
    rawAppUrl = envAppUrl;
  }

  // 2. If no valid envAppUrl, extract host from req (ignoring proxy wrapper hosts like aistudio.google.com)
  if (!rawAppUrl && req) {
    let protocol = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim() || req.protocol || "https";
    const rawHost = req.headers["x-forwarded-host"] || req.headers.host;
    const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;

    if (host && !host.includes("aistudio.google.com") && !host.includes("google.com")) {
      if (!host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
        protocol = "https";
      }
      rawAppUrl = `${protocol}://${host}`;
    }
  }

  // 3. Fallback to container URL
  if (!rawAppUrl) {
    rawAppUrl = "https://ais-dev-6fwch3pkofmz775us6g5ge-722424106597.asia-southeast1.run.app";
  }

  // Ensure non-localhost rawAppUrl always uses https
  if (!rawAppUrl.startsWith("http://localhost") && !rawAppUrl.startsWith("http://127.0.0.1")) {
    rawAppUrl = rawAppUrl.replace(/^http:\/\//, "https://");
  }

  // Runtime Credential Verification
  const credentialsStatus = {
    GOOGLE_CLIENT_ID_EXISTS: Boolean(clientId),
    GOOGLE_CLIENT_SECRET_EXISTS: Boolean(clientSecret),
    CLIENT_ID_PREFIX: clientId ? `${clientId.substring(0, 18)}...` : "NOT_SET",
    RAW_APP_URL: rawAppUrl,
  };

  console.log("[OAUTH DEBUG] [Runtime Credentials Verification]", credentialsStatus);

  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing Google OAuth credentials. GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured in environment."
    );
  }

  const appUrl = rawAppUrl.replace(/\/$/, "");
  const redirectUri = `${appUrl}/auth/youtube/callback`;

  console.log("[OAUTH DEBUG] [OAuth2Client Initialized]", { redirectUri, clientId, appUrl });

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Encrypts a session object into a secure base64 token using SESSION_SECRET
 */
export function encryptSession(session: StoredSession): string {
  const secret = process.env.SESSION_SECRET || "default_orvix_youtube_secret_key_32b";
  const key = crypto.createHash("sha256").update(secret).digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const jsonStr = JSON.stringify(session);
  let encrypted = cipher.update(jsonStr, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Decrypts an encrypted session string using SESSION_SECRET
 */
export function decryptSession(encryptedStr: string): StoredSession | null {
  try {
    const secret = process.env.SESSION_SECRET || "default_orvix_youtube_secret_key_32b";
    const key = crypto.createHash("sha256").update(secret).digest();
    const parts = encryptedStr.split(":");
    if (parts.length !== 3) return null;

    const [ivHex, authTagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return JSON.parse(decrypted);
  } catch (err) {
    console.error("Failed to decrypt session token:", err);
    return null;
  }
}

/**
 * Save current session store
 */
export function setSessionStore(session: StoredSession | null) {
  memoryStore = session;
}

/**
 * Retrieve current session store
 */
export function getSessionStore(): StoredSession | null {
  return memoryStore;
}

/**
 * Generates Google OAuth authorization URL
 */
export function generateAuthUrl(state: string, req?: express.Request): string {
  const oauth2Client = getOAuth2Client(req);
  const authorizationRedirectUri = (oauth2Client as any).redirectUri;

  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: true,
    scope: YOUTUBE_SCOPES,
    state,
  });

  console.log("[OAUTH DEBUG] Step 1 - Authorization URL Generated:", url);
  console.log("[OAUTH DEBUG] Step 2 - Redirect URI used during authorization:", authorizationRedirectUri);

  return url;
}

/**
 * Helper to parse YouTube API errors into readable responses
 */
export function parseYouTubeError(err: any): { error: string; message: string; statusCode: number } {
  const message = err?.message || String(err);
  const responseData = err?.response?.data;

  if (message.includes("redirect_uri_mismatch") || responseData?.error === "redirect_uri_mismatch") {
    return {
      error: "redirect_uri_mismatch",
      message: "OAuth redirect URI mismatch. Please verify APP_URL and Google Cloud Console settings.",
      statusCode: 400,
    };
  }

  if (message.includes("invalid_client") || responseData?.error === "invalid_client") {
    return {
      error: "invalid_client",
      message: "Invalid Google Client ID or Secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.",
      statusCode: 400,
    };
  }

  if (message.includes("invalid_grant") || responseData?.error === "invalid_grant") {
    return {
      error: "invalid_grant",
      message: "Authorization code or refresh token is invalid or expired. Please reconnect YouTube.",
      statusCode: 401,
    };
  }

  if (message.includes("quotaExceeded") || responseData?.error?.errors?.[0]?.reason === "quotaExceeded") {
    return {
      error: "quotaExceeded",
      message: "YouTube API daily quota exceeded. Please try again tomorrow or request a quota increase.",
      statusCode: 403,
    };
  }

  if (message.includes("missing_refresh_token")) {
    return {
      error: "missing_refresh_token",
      message: "Missing refresh token. Please disconnect and reconnect YouTube with consent.",
      statusCode: 401,
    };
  }

  if (message.includes("expired_token")) {
    return {
      error: "expired_token",
      message: "YouTube access token has expired and could not be refreshed. Please reconnect.",
      statusCode: 401,
    };
  }

  return {
    error: "network_failure",
    message: message || "An unexpected network or YouTube API error occurred.",
    statusCode: 500,
  };
}

let exchangeCodeCallCount = 0;
let getTokenCallCount = 0;

/**
 * Handles OAuth code exchange and fetches YouTube channel profile
 */
export async function exchangeCodeAndFetchChannel(code: string, req?: express.Request): Promise<StoredSession> {
  exchangeCodeCallCount++;
  const oauth2Client = getOAuth2Client(req);
  const tokenExchangeRedirectUri = (oauth2Client as any).redirectUri;

  console.log(`[OAUTH DEBUG] Step 3 - Token exchange redirect_uri:`, tokenExchangeRedirectUri);
  console.log(`[OAUTH DEBUG] exchangeCodeAndFetchChannel execution #${exchangeCodeCallCount} with code length:`, code?.length);

  getTokenCallCount++;
  console.log(`[OAUTH DEBUG] Calling oauth2Client.getToken(code) call #${getTokenCallCount}...`);
  
  let tokenResponse;
  try {
    tokenResponse = await oauth2Client.getToken(code);
    console.log(`[OAUTH DEBUG] Step 4 - Token exchange SUCCESS:`, {
      hasAccessToken: Boolean(tokenResponse.tokens?.access_token),
      hasRefreshToken: Boolean(tokenResponse.tokens?.refresh_token),
      tokenType: tokenResponse.tokens?.token_type,
      expiryDate: tokenResponse.tokens?.expiry_date,
      scope: tokenResponse.tokens?.scope,
    });
  } catch (getTokenErr: any) {
    console.error(`[OAUTH DEBUG] Step 4 - Token exchange ERROR:`, {
      message: getTokenErr?.message,
      code: getTokenErr?.code,
      responseErrorData: getTokenErr?.response?.data,
    });
    throw getTokenErr;
  }

  const { tokens } = tokenResponse;

  if (!tokens.access_token) {
    throw new Error("Failed to retrieve access_token from Google OAuth response.");
  }

  console.log("[OAUTH DEBUG] Calling oauth2Client.setCredentials(tokens)...");
  oauth2Client.setCredentials(tokens);

  console.log("[OAUTH DEBUG] Calling youtube.channels.list(mine: true)...");
  const youtube = google.youtube({ version: "v3", auth: oauth2Client });
  const response = await youtube.channels.list({
    part: ["snippet", "statistics"],
    mine: true,
  });

  const channelItem = response.data.items?.[0];
  if (!channelItem) {
    throw new Error("No YouTube channel found for this Google account.");
  }

  const channel: YouTubeChannel = {
    id: channelItem.id || "",
    title: channelItem.snippet?.title || "YouTube Channel",
    thumbnail:
      channelItem.snippet?.thumbnails?.default?.url ||
      channelItem.snippet?.thumbnails?.medium?.url ||
      channelItem.snippet?.thumbnails?.high?.url ||
      "",
    subscriberCount: channelItem.statistics?.subscriberCount || "0",
  };

  const session: StoredSession = {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expiry_date: tokens.expiry_date || Date.now() + 3600 * 1000,
    id_token: tokens.id_token || undefined,
    scope: tokens.scope || undefined,
    token_type: tokens.token_type || undefined,
    channel,
    connectedAt: new Date().toISOString(),
  };

  return session;
}

/**
 * Ensures access token is active, refreshing automatically using refresh_token if expired
 */
export async function getValidCredentials(session: StoredSession): Promise<{
  oauth2Client: OAuth2Client;
  updatedSession: StoredSession;
}> {
  const oauth2Client = getOAuth2Client();

  oauth2Client.setCredentials({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expiry_date: session.expiry_date,
  });

  const isExpired = session.expiry_date ? session.expiry_date <= Date.now() + 60000 : false;

  if (isExpired) {
    if (!session.refresh_token) {
      throw new Error("missing_refresh_token");
    }

    try {
      const { credentials } = await oauth2Client.refreshAccessToken();

      session.access_token = credentials.access_token || session.access_token;
      if (credentials.refresh_token) {
        session.refresh_token = credentials.refresh_token;
      }
      if (credentials.expiry_date) {
        session.expiry_date = credentials.expiry_date;
      }

      oauth2Client.setCredentials(credentials);
    } catch (err: any) {
      console.error("Error refreshing YouTube access token:", err);
      throw new Error("expired_token");
    }
  }

  return { oauth2Client, updatedSession: session };
}

/**
 * Uploads video to YouTube using multipart upload
 */
export async function uploadVideoToYouTube(
  session: StoredSession,
  fileBuffer: Buffer,
  mimeType: string,
  params: {
    title: string;
    description: string;
    privacyStatus?: string;
    tags?: string[] | string;
    categoryId?: string;
  }
) {
  const { oauth2Client, updatedSession } = await getValidCredentials(session);

  const youtube = google.youtube({ version: "v3", auth: oauth2Client });

  const tagsArray = Array.isArray(params.tags)
    ? params.tags
    : typeof params.tags === "string" && params.tags.trim()
    ? params.tags.split(",").map((t) => t.trim())
    : [];

  const mediaStream = Readable.from(fileBuffer);

  const response = await youtube.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: {
        title: params.title || "Uploaded Video",
        description: params.description || "",
        tags: tagsArray,
        categoryId: params.categoryId || "22",
      },
      status: {
        privacyStatus: params.privacyStatus || "public",
      },
    },
    media: {
      mimeType: mimeType || "video/mp4",
      body: mediaStream,
    },
  });

  const videoId = response.data.id;
  if (!videoId) {
    throw new Error("YouTube API returned empty video ID after upload.");
  }

  return {
    videoId,
    videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
    title: response.data.snippet?.title || params.title,
    publishedAt: response.data.snippet?.publishedAt || new Date().toISOString(),
    updatedSession,
  };
}

/**
 * Revokes tokens when disconnecting
 */
export async function revokeYouTubeToken(session: StoredSession) {
  try {
    const oauth2Client = getOAuth2Client();
    const token = session.refresh_token || session.access_token;
    if (token) {
      await oauth2Client.revokeToken(token);
    }
  } catch (err) {
    console.warn("Failed to revoke YouTube token during disconnect:", err);
  }
}
