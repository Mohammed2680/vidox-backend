import "dotenv/config";
import express from "express";
import rateLimit from "express-rate-limit";
import { resolvePublicMedia } from "./media-resolver.js";

const app = express();
const port = Number(process.env.PORT || 8080);
const apiKey = String(process.env.YOUTUBE_API_KEY || "").trim();
const cacheTtlMs = Number(process.env.CACHE_TTL_MS || 300000);
const defaultQuery = String(process.env.DEFAULT_QUERY || "technology").trim().slice(0, 100);
const cache = new Map();

app.disable("x-powered-by");
app.use(rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  limit: Number(process.env.RATE_LIMIT_MAX || 30),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "rate_limited" }
}));

const text = (value, fallback = "") => {
  const result = String(value ?? fallback).trim();
  return result;
};

function cacheKey({ q, hl, region, pageToken }) {
  return JSON.stringify({ q, hl, region, pageToken });
}

function getCached(key) {
  const entry = cache.get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + cacheTtlMs });
  // Keep the process bounded if a client sends many distinct queries.
  if (cache.size > 500) cache.delete(cache.keys().next().value);
}

async function youtubeJson(path, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  Object.entries({ ...params, key: apiKey }).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  });
  const response = await fetch(url, { headers: { accept: "application/json" } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const reason = body?.error?.errors?.[0]?.reason || "youtube_api_error";
    const error = new Error(reason);
    error.status = response.status;
    throw error;
  }
  return body;
}

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, configured: Boolean(apiKey) });
});

app.get("/v1/resolve", async (req, res) => {
  const sourceUrl = text(req.query.url).slice(0, 2000);
  if (!sourceUrl) return res.status(400).json({ error: "url_required" });
  try {
    return res.json(await resolvePublicMedia(sourceUrl));
  } catch (error) {
    console.error("Public media resolve failed", error.message);
    return res.status(422).json({ error: "public_media_unavailable" });
  }
});

app.get("/v1/recommendations", async (req, res) => {
  if (!apiKey) return res.status(503).json({ error: "backend_not_configured" });

  const q = text(req.query.q, defaultQuery).slice(0, 100);
  const hl = text(req.query.hl, "ar").slice(0, 10);
  const region = text(req.query.region, "SA").toUpperCase().slice(0, 2);
  const pageToken = text(req.query.pageToken).slice(0, 200);
  const key = cacheKey({ q, hl, region, pageToken });
  const cached = getCached(key);
  if (cached) return res.json(cached);

  try {
    const search = await youtubeJson("search", {
      part: "snippet",
      type: "video",
      maxResults: 10,
      order: "relevance",
      safeSearch: "strict",
      relevanceLanguage: hl,
      regionCode: region,
      q,
      pageToken
    });

    const ids = (search.items || []).map(item => item.id?.videoId).filter(Boolean);
    const details = ids.length ? await youtubeJson("videos", {
      part: "snippet,contentDetails,statistics",
      id: ids.join(",")
    }) : { items: [] };
    const byId = new Map((details.items || []).map(item => [item.id, item]));

    const items = (search.items || []).map(item => {
      const videoId = item.id?.videoId;
      const detail = byId.get(videoId);
      if (!videoId || !item.snippet?.title) return null;
      const count = detail?.statistics?.viewCount;
      return {
        videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle || "",
        thumbnailUrl: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || null,
        viewCount: count ? Number(count) : null,
        duration: detail?.contentDetails?.duration || null,
        publishedAt: item.snippet.publishedAt || null
      };
    }).filter(Boolean);

    const payload = { items, nextPageToken: search.nextPageToken || null };
    setCached(key, payload);
    return res.json(payload);
  } catch (error) {
    console.error("YouTube request failed", { status: error.status, reason: error.message });
    return res.status(error.status === 403 ? 502 : 502).json({ error: "upstream_unavailable" });
  }
});

export { app };

if (process.env.NODE_ENV !== "test") {
  app.listen(port, "0.0.0.0", () => {
    console.log(`VIDOX recommendations backend listening on ${port}`);
  });
}
