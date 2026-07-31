import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { publishQueue } from "./publishQueue.js";
import {
  generateAuthUrl,
  exchangeCodeAndFetchChannel,
  getValidCredentials,
  uploadVideoToYouTube,
  revokeYouTubeToken,
  encryptSession,
  decryptSession,
  setSessionStore,
  getSessionStore,
  parseYouTubeError,
  StoredSession,
} from "./youtubeService.js";

export const app = express();

// Configure Cloudinary if credentials exist
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

// Secure CORS Configuration - Allows only specific frontend domains (no wildcard *)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const configuredFrontends = [
    process.env.FRONTEND_URL,
    process.env.APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter(Boolean) as string[];

  if (origin) {
    const isAllowed =
      configuredFrontends.some((f) => origin.startsWith(f.replace(/\/$/, ''))) ||
      (process.env.CORS_ALLOWED_ORIGINS &&
        process.env.CORS_ALLOWED_ORIGINS.split(",").map((o) => o.trim()).includes(origin)) ||
      /\.vercel\.app$/.test(origin) ||
      /\.run\.app$/.test(origin);

    if (isAllowed) {
      res.header("Access-Control-Allow-Origin", origin);
    }
  } else if (configuredFrontends.length > 0) {
    res.header("Access-Control-Allow-Origin", configuredFrontends[0]);
  }

  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization, Cookie, X-Session-Token"
  );
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: "500mb" }));
app.use(express.urlencoded({ extended: true, limit: "500mb" }));

// Helper to extract session from Cookie header, X-Session-Token header, or Memory Store
function getSessionFromRequest(req: express.Request): StoredSession | null {
  // 1. Try memory store first
  const mem = getSessionStore();
  if (mem) return mem;

  // 2. Try X-Session-Token or Authorization Bearer header
  const tokenHeader =
    (req.headers["x-session-token"] as string) ||
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : null);

  if (tokenHeader) {
    const decrypted = decryptSession(decodeURIComponent(tokenHeader));
    if (decrypted) {
      setSessionStore(decrypted);
      return decrypted;
    }
  }

  // 3. Try cookie header
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  const match = cookieHeader.match(/orvix_yt_session=([^;]+)/);
  if (!match) return null;

  const decrypted = decryptSession(decodeURIComponent(match[1]));
  if (decrypted) {
    setSessionStore(decrypted);
  }
  return decrypted;
}

// Helper to write session cookie and expose session token header
function setSessionCookie(res: express.Response, session: StoredSession): string {
  setSessionStore(session);
  const encrypted = encryptSession(session);

  res.cookie("orvix_yt_session", encrypted, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });

  res.header("X-Session-Token", encrypted);
  return encrypted;
}

// Helper to clear session cookie
function clearSessionCookie(res: express.Response) {
  setSessionStore(null);
  res.clearCookie("orvix_yt_session", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
}

// Multer storage for video uploads (up to 500MB on Cloud Run)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 * 1024 },
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "YouTube OAuth & Data API Cloud Run Backend",
    timestamp: new Date().toISOString(),
  });
});

// ROUTE 1: GET /api/auth/youtube/connect
app.get("/api/auth/youtube/connect", (req, res) => {
  try {
    const state = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const authUrl = generateAuthUrl(state, req);

    console.log("[OAUTH DEBUG] Connect hit:", {
      originalUrl: req.originalUrl,
      query: req.query,
      generatedAuthUrl: authUrl,
    });

    if (req.query.redirect === "true") {
      console.log("[OAUTH DEBUG] Redirecting to authUrl:", authUrl);
      return res.redirect(authUrl);
    }

    return res.json({
      success: true,
      url: authUrl,
      state,
    });
  } catch (err: any) {
    console.error("Error in GET /api/auth/youtube/connect:", err);
    const parsed = parseYouTubeError(err);
    return res.status(parsed.statusCode).json(parsed);
  }
});

let callbackExecutionCount = 0;

// ROUTE 2: GET /auth/youtube/callback (and /auth/youtube/callback/)
const callbackHandler = async (req: express.Request, res: express.Response) => {
  callbackExecutionCount++;
  const { error, error_description, return_url } = req.query;
  let code = typeof req.query.code === "string" ? req.query.code : undefined;

  if (!code && return_url && typeof return_url === "string") {
    try {
      const parsedUrl = new URL(return_url, "https://ais-dev-6fwch3pkofmz775us6g5ge-722424106597.asia-southeast1.run.app");
      const extractedCode = parsedUrl.searchParams.get("code");
      if (extractedCode) {
        code = extractedCode;
        console.log(`[OAUTH DEBUG] Extracted authorization code from return_url query parameter.`);
      }
    } catch (e) {
      console.warn(`[OAUTH DEBUG] Failed to parse code from return_url:`, e);
    }
  }

  console.log(`[OAUTH DEBUG] Callback handler execution #${callbackExecutionCount}:`, {
    originalUrl: req.originalUrl,
    queryKeys: Object.keys(req.query),
    hasCode: Boolean(code),
    codeType: typeof code,
    codeLength: typeof code === "string" ? code.length : 0,
    hasError: Boolean(error),
    error: error || null,
    error_description: error_description || null,
    hasReturnUrl: Boolean(return_url),
  });

  const getErrorHtml = (errorText: string) => `
    <!DOCTYPE html>
    <html>
      <head>
        <title>YouTube Authentication Failed</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="background:#0A0A0F;color:#fff;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;padding:20px;box-sizing:border-box;">
        <script>
          (function() {
            const err = ${JSON.stringify(errorText)};
            console.log('[OAUTH DEBUG] Callback page loaded with error:', err);
            
            try {
              if (window.opener && !window.opener.closed) {
                console.log('[OAUTH DEBUG] Posting YOUTUBE_AUTH_ERROR to window.opener');
                window.opener.postMessage({ type: 'YOUTUBE_AUTH_ERROR', error: err }, '*');
              }
            } catch (e) { console.error(e); }

            try {
              if (typeof BroadcastChannel !== 'undefined') {
                const bc = new BroadcastChannel('youtube_oauth');
                bc.postMessage({ type: 'YOUTUBE_AUTH_ERROR', error: err });
                bc.close();
              }
            } catch (e) { console.error(e); }

            try {
              localStorage.setItem('youtube_oauth_signal', JSON.stringify({ type: 'YOUTUBE_AUTH_ERROR', error: err, time: Date.now() }));
            } catch (e) { console.error(e); }

            setTimeout(function() {
              try { window.close(); } catch (e) {}
            }, 800);
          })();
        </script>
        <div style="text-align:center;max-width:400px;background:#121218;padding:32px;border-radius:24px;border:1px solid rgba(244,63,94,0.2);box-shadow:0 20px 25px -5px rgba(0,0,0,0.5);">
          <div style="width:56px;height:56px;border-radius:50%;background:rgba(244,63,94,0.15);border:1px solid rgba(244,63,94,0.3);color:#f43f5e;display:flex;align-items:center;justify-content:center;margin:0 auto 16px auto;font-size:28px;">✕</div>
          <h2 style="color:#ffffff;margin:0 0 8px 0;font-size:20px;font-weight:800;">YouTube Auth Error</h2>
          <p style="color:#cbd5e1;margin:0 0 20px 0;font-size:14px;line-height:1.5;">${errorText}</p>
          <button onclick="window.close(); setTimeout(function(){ window.location.href='/'; }, 300);" style="background:#f43f5e;color:#fff;border:none;padding:12px 24px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;width:100%;">
            Close & Return to App
          </button>
        </div>
      </body>
    </html>
  `;

  if (error) {
    console.error("YouTube OAuth callback error:", error, error_description);
    return res.send(getErrorHtml(String(error_description || error)));
  }

  if (!code || typeof code !== "string") {
    console.warn(`[OAUTH DEBUG] Callback execution #${callbackExecutionCount} missing code parameter!`);
    return res.status(400).send(getErrorHtml("Missing authorization code."));
  }

  try {
    console.log(`[OAUTH DEBUG] Invoking exchangeCodeAndFetchChannel for callback execution #${callbackExecutionCount}`);
    const session = await exchangeCodeAndFetchChannel(code, req);
    setSessionCookie(res, session);

    console.log(`[OAUTH DEBUG] Token exchange & channel fetch succeeded for callback execution #${callbackExecutionCount}:`, {
      channelId: session.channel?.id,
      channelTitle: session.channel?.title,
      hasRefreshToken: Boolean(session.refresh_token),
      hasAccessToken: Boolean(session.access_token),
    });

    const channelName = session.channel?.title || "Channel";

    return res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>YouTube Connected</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="background:#0A0A0F;color:#fff;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;padding:20px;box-sizing:border-box;">
          <script>
            (function() {
              console.log('[OAUTH DEBUG] Callback success page loaded. window.opener exists:', Boolean(window.opener));
              
              try {
                if (window.opener && !window.opener.closed) {
                  console.log('[OAUTH DEBUG] Posting YOUTUBE_AUTH_SUCCESS to window.opener');
                  window.opener.postMessage({ type: 'YOUTUBE_AUTH_SUCCESS' }, '*');
                }
              } catch (e) { console.error(e); }

              try {
                if (typeof BroadcastChannel !== 'undefined') {
                  const bc = new BroadcastChannel('youtube_oauth');
                  bc.postMessage({ type: 'YOUTUBE_AUTH_SUCCESS' });
                  bc.close();
                }
              } catch (e) { console.error(e); }

              try {
                localStorage.setItem('youtube_oauth_signal', JSON.stringify({ type: 'YOUTUBE_AUTH_SUCCESS', time: Date.now() }));
              } catch (e) { console.error(e); }

              setTimeout(function() {
                try { window.close(); } catch (e) {}
              }, 600);
            })();
          </script>
          <div style="text-align:center;max-width:400px;background:#121218;padding:32px;border-radius:24px;border:1px solid rgba(16,185,129,0.2);box-shadow:0 20px 25px -5px rgba(0,0,0,0.5);">
            <div style="width:56px;height:56px;border-radius:50%;background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.3);color:#10b981;display:flex;align-items:center;justify-content:center;margin:0 auto 16px auto;font-size:28px;">✓</div>
            <h2 style="color:#ffffff;margin:0 0 8px 0;font-size:20px;font-weight:800;">YouTube Account Connected!</h2>
            <p style="color:#cbd5e1;margin:0 0 20px 0;font-size:14px;line-height:1.5;"><strong>${channelName}</strong> is now authorized.</p>
            <button onclick="window.close(); setTimeout(function(){ window.location.href='/'; }, 300);" style="background:#10b981;color:#fff;border:none;padding:12px 24px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;width:100%;">
              Return to App
            </button>
          </div>
        </body>
      </html>
    `);
  } catch (err: any) {
    console.error(`[OAUTH DEBUG] Error in exchangeCodeAndFetchChannel for callback execution #${callbackExecutionCount}:`, err);
    const parsed = parseYouTubeError(err);
    console.error(`[OAUTH DEBUG] Parsed YouTube Error:`, parsed);

    return res.send(getErrorHtml(parsed.message));
  }
};

app.get(
  [
    "/auth/youtube/callback",
    "/auth/youtube/callback/",
    "/api/auth/youtube/callback",
    "/api/auth/youtube/callback/",
  ],
  callbackHandler
);

// ROUTE 3: GET /api/youtube/account
app.get("/api/youtube/account", async (req, res) => {
  try {
    const session = getSessionFromRequest(req);

    if (!session || !session.access_token) {
      return res.json({ connected: false });
    }

    try {
      const { updatedSession } = await getValidCredentials(session);
      setSessionCookie(res, updatedSession);

      return res.json({
        connected: true,
        channel: updatedSession.channel || null,
        connectedAt: updatedSession.connectedAt,
      });
    } catch (err: any) {
      console.error("Token validation error in GET /api/youtube/account:", err);
      clearSessionCookie(res);
      const parsed = parseYouTubeError(err);
      return res.status(parsed.statusCode).json({
        connected: false,
        error: parsed.error,
        message: parsed.message,
      });
    }
  } catch (err: any) {
    console.error("Error in GET /api/youtube/account:", err);
    const parsed = parseYouTubeError(err);
    return res.status(parsed.statusCode).json({
      connected: false,
      error: parsed.error,
      message: parsed.message,
    });
  }
});

// ROUTE 4: POST /api/youtube/upload
app.post("/api/youtube/upload", upload.single("video"), async (req, res) => {
  try {
    const session = getSessionFromRequest(req);

    if (!session || !session.access_token) {
      return res.status(401).json({
        error: "not_connected",
        message: "No YouTube account connected. Please connect YouTube first.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: "missing_video_file",
        message: "A video file is required for YouTube upload.",
      });
    }

    const { title, description, privacyStatus, tags, categoryId } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        error: "missing_title",
        message: "Video title is required.",
      });
    }

    const uploadResult = await uploadVideoToYouTube(
      session,
      req.file.buffer,
      req.file.mimetype,
      {
        title: title.trim(),
        description: description || "",
        privacyStatus: privacyStatus || "public",
        tags,
        categoryId: categoryId || "22",
      }
    );

    setSessionCookie(res, uploadResult.updatedSession);

    return res.json({
      success: true,
      status: "Uploaded",
      videoId: uploadResult.videoId,
      videoUrl: uploadResult.videoUrl,
      title: uploadResult.title,
      publishedAt: uploadResult.publishedAt,
    });
  } catch (err: any) {
    console.error("Error in POST /api/youtube/upload:", err);
    const parsed = parseYouTubeError(err);
    return res.status(parsed.statusCode).json({
      success: false,
      error: parsed.error,
      message: parsed.message,
    });
  }
});

// ROUTE 5: POST /api/youtube/disconnect
app.post("/api/youtube/disconnect", async (req, res) => {
  try {
    const session = getSessionFromRequest(req);
    if (session) {
      await revokeYouTubeToken(session);
    }
    clearSessionCookie(res);

    return res.json({
      success: true,
      connected: false,
      message: "YouTube account disconnected successfully.",
    });
  } catch (err: any) {
    console.error("Error in POST /api/youtube/disconnect:", err);
    clearSessionCookie(res);
    return res.json({
      success: true,
      connected: false,
      message: "YouTube account disconnected.",
    });
  }
});

// ROUTE 6: GET /api/media/status
app.get("/api/media/status", (req, res) => {
  res.json({
    status: "ok",
    cloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
    maxFileSize: "500MB",
    service: "Cloud Run Media Processing Service",
  });
});

// ROUTE 7: POST /api/media/upload
app.post("/api/media/upload", upload.array("files", 10), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, error: "No files uploaded." });
    }

    const mediaList = [];
    for (const file of files) {
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        const uploadStream = () =>
          new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              { resource_type: "auto" },
              (err, result) => {
                if (err) reject(err);
                else resolve(result);
              }
            );
            stream.end(file.buffer);
          });
        const cldResult: any = await uploadStream();
        mediaList.push({
          mediaId: cldResult.public_id,
          cloudinaryPublicId: cldResult.public_id,
          secureUrl: cldResult.secure_url,
          thumbnailUrl: cldResult.secure_url,
          resourceType: cldResult.resource_type,
          format: cldResult.format,
          width: cldResult.width,
          height: cldResult.height,
          size: cldResult.bytes,
          duration: cldResult.duration || 0,
          originalName: file.originalname,
          uploadedAt: new Date().toISOString(),
        });
      } else {
        const base64 = file.buffer.toString("base64");
        const dataUrl = `data:${file.mimetype};base64,${base64}`;
        mediaList.push({
          mediaId: `media_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          secureUrl: dataUrl,
          thumbnailUrl: dataUrl,
          resourceType: file.mimetype.startsWith("video/") ? "video" : "image",
          format: file.mimetype.split("/")[1] || "bin",
          size: file.size,
          originalName: file.originalname,
          uploadedAt: new Date().toISOString(),
        });
      }
    }

    return res.json({ success: true, media: mediaList });
  } catch (err: any) {
    console.error("Error in POST /api/media/upload:", err);
    return res.status(500).json({ success: false, error: err.message || "Upload failed." });
  }
});

// ROUTE 8: POST /api/media/delete
app.post("/api/media/delete", async (req, res) => {
  try {
    const { publicId, resourceType } = req.body;
    if (publicId && process.env.CLOUDINARY_CLOUD_NAME) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType || "image" });
    }
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ROUTE 9: POST /api/publish/submit
app.post("/api/publish/submit", async (req, res) => {
  try {
    const { userId, postId, content, mediaUrls } = req.body;
    const job = publishQueue.enqueueJob({
      userId: userId || "anonymous",
      postId: postId || `post_${Date.now()}`,
      post: { content: content || "", mediaUrls },
    });
    return res.json({ success: true, jobs: [job] });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ROUTE 10: POST /api/publish/retry
app.post("/api/publish/retry", async (req, res) => {
  try {
    const { jobId } = req.body;
    return res.json({ success: true, jobId });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default app;
